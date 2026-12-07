import type { IncomingMessage, ServerResponse } from 'node:http';
import { ALL_LESSONS, findLesson } from '../src/data/lessons';
import { buildSystemPrompt, TUTOR_TOOLS } from '../src/server/tutorPrompt';
import { runTool } from '../src/server/tools';
import { hasUpstreamKey, streamChat, UpstreamError, type ChatMessage } from '../src/server/zai';
import {
  LIMITS,
  parseCookie,
  readQuota,
  secondsToUtcMidnight,
  signQuota,
  takeBudget,
  utcDay,
} from '../src/server/limits';
import { probePublicUrl } from '../src/server/ssrf';

export const config = { maxDuration: 30 };

const MAX_BODY_BYTES = 24 * 1024;
const MAX_TURNS = 8;
const MAX_TURN_CHARS = 1500;
const MAX_TOTAL_CHARS = 6000;
const COOKIE = 'nc_tutor';
const UPSTREAM_TIMEOUT_MS = 25_000;

type Body = { lessonId?: unknown; step?: unknown; messages?: unknown };

function sendJson(res: ServerResponse, status: number, payload: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(JSON.stringify(payload));
}

async function readBody(req: IncomingMessage): Promise<string | null> {
  const declared = Number(req.headers['content-length'] ?? 0);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    size += buffer.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function originAllowed(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return false;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  const forwarded = req.headers['x-forwarded-host'];
  const hostHeader = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : (req.headers.host ?? '');
  if (parsed.host === hostHeader) return true;
  // Local development: Vite proxies /api/tutor, so origin and host differ by port.
  if (process.env.NODE_ENV !== 'production' && (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')) {
    return true;
  }
  const pinned = process.env.TUTOR_ALLOWED_ORIGIN;
  return Boolean(pinned) && origin === pinned;
}

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
  return first || req.socket.remoteAddress || 'unknown';
}

function sanitizeTurns(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  const turns: ChatMessage[] = [];
  for (const item of input.slice(-MAX_TURNS)) {
    if (!item || typeof item !== 'object') continue;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== 'user' && role !== 'assistant') continue;
    if (typeof content !== 'string') continue;
    const text = content.trim().slice(0, MAX_TURN_CHARS);
    if (!text) continue;
    turns.push({ role, content: text });
  }
  while (turns.length && turns[0].role === 'assistant') turns.shift();
  let total = turns.reduce((sum, turn) => sum + (turn.content?.length ?? 0), 0);
  while (turns.length > 1 && total > MAX_TOTAL_CHARS) {
    total -= turns[0].content?.length ?? 0;
    turns.shift();
  }
  return turns;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function mockReply(
  lessonId: string,
  stepIndex: number,
  userText: string,
  send: (event: unknown) => void,
) {
  const lesson = findLesson(lessonId);
  const step = lesson.steps[Math.min(stepIndex, lesson.steps.length - 1)];

  if (/^\/next\b/i.test(userText) && stepIndex + 1 < lesson.steps.length) {
    const next = lesson.steps[stepIndex + 1];
    send({
      type: 'tool',
      name: 'goto_step',
      ok: true,
      label: `Moved to ${lesson.title} · ${next.short}`,
      action: { lessonId: lesson.id, stepIndex: stepIndex + 1 },
    });
    return sendText(send, `Mock mode moved you to “${next.title}”. Add ZAI_API_KEY for real answers.`);
  }

  const probe = userText.match(/^\/probe\s+(\S+)/i);
  if (probe) {
    const outcome = await probePublicUrl(probe[1]);
    send(
      outcome.ok
        ? {
            type: 'tool',
            name: 'check_url',
            ok: true,
            label: `Checked ${new URL(outcome.url).host} · ${outcome.status} in ${outcome.ms} ms`,
          }
        : { type: 'tool', name: 'check_url', ok: false, label: `Probe stopped · ${outcome.error}` },
    );
    return sendText(
      send,
      outcome.ok
        ? `Mock probe: ${outcome.url} answered ${outcome.status} in ${outcome.ms} ms.`
        : `Mock probe refused: ${outcome.error}`,
    );
  }

  return sendText(
    send,
    `Mock tutor (ZAI_API_KEY is unset): you are on “${step.title}”. Ask about this step, or try “/next” and “/probe https://example.com”.`,
  );
}

async function sendText(send: (event: unknown) => void, text: string) {
  for (const piece of text.match(/[\s\S]{1,24}/g) ?? []) {
    send({ type: 'text', value: piece });
    await pause(12);
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST');
    return sendJson(res, 405, { error: 'Use POST.', code: 'method' });
  }
  if (!originAllowed(req)) {
    return sendJson(res, 403, { error: 'Requests must come from the N-Capsule site.', code: 'origin' });
  }

  const raw = await readBody(req);
  if (raw === null) return sendJson(res, 413, { error: 'That request is too large.', code: 'size' });

  let body: Body;
  try {
    body = JSON.parse(raw) as Body;
  } catch {
    return sendJson(res, 400, { error: 'Send JSON.', code: 'body' });
  }

  const lessonId =
    typeof body.lessonId === 'string' && ALL_LESSONS.some((lesson) => lesson.id === body.lessonId)
      ? body.lessonId
      : ALL_LESSONS[0].id;
  const lesson = findLesson(lessonId);
  const requestedStep = Number(body.step);
  const stepIndex = Number.isFinite(requestedStep)
    ? Math.min(Math.max(Math.trunc(requestedStep), 0), lesson.steps.length - 1)
    : 0;

  const turns = sanitizeTurns(body.messages);
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    return sendJson(res, 400, { error: 'Send a question first.', code: 'body' });
  }

  const budget = takeBudget(clientIp(req));
  if (!budget.ok) {
    const message =
      budget.reason === 'minute'
        ? 'That is a lot of questions at once. Give it a few seconds.'
        : 'The tutor has hit its limit for today. Try again tomorrow.';
    return sendJson(res, 429, { error: message, code: 'rate' }, { 'retry-after': String(budget.retryAfter) });
  }

  const apiKey = process.env.ZAI_API_KEY ?? '';
  // The cookie is signed with a server-only secret, so a visitor cannot forge a
  // lower usage count. Rotating TUTOR_COOKIE_SECRET resets everyone's budget.
  const secret = process.env.TUTOR_COOKIE_SECRET || apiKey || 'n-capsule-local-dev';
  const secure = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';
  const quota = readQuota(parseCookie(req.headers.cookie, COOKIE), secret);
  const used = quota && quota.day === utcDay() ? quota.used : 0;

  if (used >= LIMITS.visitorPerDay) {
    return sendJson(
      res,
      429,
      {
        error: `You have used all ${LIMITS.visitorPerDay} tutor messages for today. It resets at midnight UTC.`,
        code: 'quota',
      },
      { 'retry-after': String(secondsToUtcMidnight()) },
    );
  }

  const nextQuota = { day: utcDay(), used: used + 1 };
  const cookie = `${COOKIE}=${signQuota(nextQuota, secret)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${secondsToUtcMidnight()}${
    secure ? '; Secure' : ''
  }`;

  const mock = !hasUpstreamKey() && process.env.NODE_ENV !== 'production';
  if (!hasUpstreamKey() && !mock) {
    return sendJson(res, 503, {
      error: 'The tutor is not configured yet. Add ZAI_API_KEY to the deployment, then redeploy.',
      code: 'unconfigured',
    });
  }

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-store, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
    'x-tutor-remaining': String(LIMITS.visitorPerDay - nextQuota.used),
    'set-cookie': cookie,
  });

  const send = (event: unknown) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const controller = new AbortController();
  let finished = false;
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  res.on('close', () => {
    if (!finished) controller.abort();
  });

  const messages: ChatMessage[] = [{ role: 'system', content: buildSystemPrompt(lesson.id, stepIndex) }, ...turns];
  let sawText = false;
  const onText = (text: string) => {
    sawText = true;
    send({ type: 'text', value: text });
  };

  try {
    if (mock) {
      await mockReply(lesson.id, stepIndex, String(turns[turns.length - 1].content ?? ''), send);
      sawText = true;
    } else {
      const calls = await streamChat({ messages, tools: TUTOR_TOOLS, signal: controller.signal, onText });
      const call = calls[0];
      if (call) {
        const outcome = await runTool(call.function.name, call.function.arguments, { lessonId: lesson.id, stepIndex });
        send({ type: 'tool', name: call.function.name, ok: outcome.ok, label: outcome.label, action: outcome.action });
        messages.push({ role: 'assistant', content: null, tool_calls: [call] });
        messages.push({
          role: 'tool',
          tool_call_id: call.id || 'call_0',
          name: call.function.name,
          content: outcome.result,
        });
        // One follow-up call turns the tool result into an answer; tools are
        // withheld so the model cannot loop and multiply spend.
        await streamChat({ messages, signal: controller.signal, onText });
      }
    }

    if (!sawText) {
      send({ type: 'text', value: 'I could not find an answer for that one. Try asking about the step you are on.' });
    }
    send({ type: 'done' });
  } catch (err) {
    const message =
      err instanceof UpstreamError
        ? err.code === 'auth'
          ? 'The tutor key was rejected by the provider. Check ZAI_API_KEY.'
          : err.code === 'busy'
            ? 'The tutor is busy right now — try again in a moment.'
            : err.code === 'unconfigured'
              ? 'The tutor is not configured yet. Add ZAI_API_KEY and redeploy.'
              : 'The tutor could not answer right now.'
        : controller.signal.aborted
          ? 'That answer took too long and was stopped.'
          : 'The tutor could not answer right now.';
    send({ type: 'error', code: err instanceof UpstreamError ? err.code : 'upstream', message });
  } finally {
    finished = true;
    clearTimeout(timer);
    res.end();
  }
}

export type ToolCall = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
};

export class UpstreamError extends Error {
  constructor(
    readonly code: 'unconfigured' | 'auth' | 'busy' | 'upstream',
    readonly status: number,
  ) {
    super(code);
  }
}

export const hasUpstreamKey = () => Boolean(process.env.ZAI_API_KEY);

const baseUrl = () => (process.env.ZAI_BASE_URL || 'https://api.z.ai/api/paas/v4').replace(/\/+$/, '');
const model = () => process.env.ZAI_MODEL || 'glm-4.7-flash';

type StreamOptions = {
  messages: ChatMessage[];
  tools?: unknown[];
  signal: AbortSignal;
  onText: (text: string) => void;
};

/** Streams an OpenAI-compatible completion and returns any tool calls it made. */
export async function streamChat({ messages, tools, signal, onText }: StreamOptions): Promise<ToolCall[]> {
  const key = process.env.ZAI_API_KEY;
  if (!key) throw new UpstreamError('unconfigured', 503);

  const response = await fetch(`${baseUrl()}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      accept: 'text/event-stream',
    },
    body: JSON.stringify({
      model: model(),
      messages,
      stream: true,
      temperature: 0.4,
      max_tokens: 400,
      ...(tools && tools.length ? { tools, tool_choice: 'auto' } : {}),
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => undefined);
    const code = response.status === 401 || response.status === 403 ? 'auth' : response.status === 429 ? 'busy' : 'upstream';
    throw new UpstreamError(code, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const calls: ToolCall[] = [];
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r/g, '');

    let cut = buffer.indexOf('\n\n');
    while (cut !== -1) {
      const frame = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      for (const line of frame.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === '[DONE]') continue;
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          continue;
        }
        const delta = (parsed as { choices?: { delta?: Record<string, unknown> }[] }).choices?.[0]?.delta;
        if (!delta) continue;
        const content = delta.content;
        if (typeof content === 'string' && content) onText(content);
        const toolDeltas = delta.tool_calls;
        if (Array.isArray(toolDeltas)) {
          for (const item of toolDeltas as Record<string, unknown>[]) {
            const index = Number(item.index ?? 0);
            const call = (calls[index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
            if (typeof item.id === 'string' && item.id) call.id = item.id;
            const fn = item.function as { name?: unknown; arguments?: unknown } | undefined;
            if (typeof fn?.name === 'string' && fn.name) call.function.name += fn.name;
            if (typeof fn?.arguments === 'string' && fn.arguments) call.function.arguments += fn.arguments;
          }
        }
      }
      cut = buffer.indexOf('\n\n');
    }
  }

  return calls.filter((call) => call.function.name);
}

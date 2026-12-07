import { findLesson } from '../data/lessons';
import { probePublicUrl } from './ssrf';

export type ToolAction = { lessonId: string; stepIndex: number };

export type ToolOutcome = {
  ok: boolean;
  label: string;
  result: string;
  action?: ToolAction;
};

export async function runTool(
  name: string,
  rawArguments: string,
  current: { lessonId: string; stepIndex: number },
): Promise<ToolOutcome> {
  let args: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(rawArguments || '{}');
    if (parsed && typeof parsed === 'object') args = parsed as Record<string, unknown>;
  } catch {
    args = {};
  }

  if (name === 'goto_step') {
    const lesson = findLesson(typeof args.lessonId === 'string' ? args.lessonId : current.lessonId);
    const requested = Number(args.step);
    const index = Number.isFinite(requested)
      ? Math.min(Math.max(Math.trunc(requested) - 1, 0), lesson.steps.length - 1)
      : 0;
    const step = lesson.steps[index];
    return {
      ok: true,
      label: `Moved to ${lesson.title} · ${step.short}`,
      result: `The reader is now on lesson ${lesson.id} (${lesson.title}), step ${index + 1} of ${lesson.steps.length}: ${step.title}. ${step.lead} Points: ${step.points.join(' ')}`,
      action: { lessonId: lesson.id, stepIndex: index },
    };
  }

  if (name === 'check_url') {
    const url = typeof args.url === 'string' ? args.url : '';
    const outcome = await probePublicUrl(url);
    if (!outcome.ok) {
      return { ok: false, label: `Probe stopped · ${outcome.error}`, result: `Probe failed: ${outcome.error}` };
    }
    const host = new URL(outcome.url).host;
    return {
      ok: true,
      label: `Checked ${host} · ${outcome.status} in ${outcome.ms} ms`,
      result: `HTTP ${outcome.status}, content-type ${outcome.contentType}, ${outcome.ms} ms, ${outcome.redirects} redirect(s), final URL ${outcome.url}`,
    };
  }

  return { ok: false, label: 'Unknown tool', result: 'That tool does not exist.' };
}

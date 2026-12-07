export type TutorTurn = { role: 'user' | 'assistant'; content: string };

export type TutorEvent =
  | { type: 'text'; value: string }
  | { type: 'tool'; name: string; ok: boolean; label: string; action?: { lessonId: string; stepIndex: number } }
  | { type: 'error'; code: string; message: string }
  | { type: 'done' };

export class TutorError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
  }
}

type Options = {
  lessonId: string;
  step: number;
  turns: TutorTurn[];
  signal: AbortSignal;
  onMeta?: (meta: { remaining: number | null }) => void;
};

export async function* streamTutor({ lessonId, step, turns, signal, onMeta }: Options): AsyncGenerator<TutorEvent> {
  const response = await fetch('/api/tutor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lessonId, step, messages: turns.slice(-8) }),
    signal,
  });

  const remainingHeader = response.headers.get('x-tutor-remaining');
  const remaining = remainingHeader === null ? null : Number(remainingHeader);
  onMeta?.({ remaining: Number.isFinite(remaining) ? remaining : null });

  if (!response.ok || !response.body) {
    let message = 'The tutor is unavailable right now.';
    let code = 'unavailable';
    try {
      const data = (await response.json()) as { error?: string; code?: string };
      if (data.error) message = data.error;
      if (data.code) code = data.code;
    } catch {
      /* non-JSON error body */
    }
    throw new TutorError(message, response.status, code);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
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
        if (!raw) continue;
        try {
          yield JSON.parse(raw) as TutorEvent;
        } catch {
          /* ignore a malformed frame instead of dropping the stream */
        }
      }
      cut = buffer.indexOf('\n\n');
    }
  }
}

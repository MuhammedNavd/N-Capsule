import { useEffect, useRef, useState } from 'react';
import { findLesson } from '../data/lessons';
import { streamTutor, TutorError, type TutorTurn } from '../lib/tutorClient';
import { Icon } from './Icon';

type Entry = { id: string; role: 'user' | 'assistant' | 'note'; text: string };

const SUGGESTIONS = ['Why does TLS come after TCP?', 'Where do the 30 ms actually go?', 'Quiz me on this step'];

type Props = {
  lessonId: string;
  step: number;
  onJump: (lessonId: string, stepIndex: number) => void;
};

export function TutorPanel({ lessonId, step, onJump }: Props) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const history = useRef<TutorTurn[]>([]);
  const abort = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const lesson = findLesson(lessonId);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries, busy, error]);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const patch = (id: string, text: string) =>
    setEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, text: entry.text + text } : entry)));

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;

    const nextHistory: TutorTurn[] = [...history.current, { role: 'user' as const, content }].slice(-8);
    history.current = nextHistory;

    const id = ++seq.current;
    const assistantId = `a${id}`;
    setEntries((prev) => [
      ...prev,
      { id: `u${id}`, role: 'user', text: content },
      { id: assistantId, role: 'assistant', text: '' },
    ]);
    setDraft('');
    setError(null);
    setBusy(true);

    const controller = new AbortController();
    abort.current = controller;
    let answer = '';

    try {
      for await (const event of streamTutor({
        lessonId,
        step,
        turns: nextHistory,
        signal: controller.signal,
        onMeta: (meta) => setRemaining(meta.remaining),
      })) {
        if (event.type === 'text') {
          answer += event.value;
          patch(assistantId, event.value);
        } else if (event.type === 'tool') {
          if (event.action) onJump(event.action.lessonId, event.action.stepIndex);
          setEntries((prev) => [...prev, { id: `n${id}-${event.name}`, role: 'note', text: event.label }]);
        } else if (event.type === 'error') {
          setError(event.message);
        }
      }
      if (answer.trim()) {
        history.current = [...history.current, { role: 'assistant' as const, content: answer }].slice(-8);
      }
    } catch (err) {
      if (controller.signal.aborted) {
        patch(assistantId, answer ? '' : 'Stopped.');
      } else if (err instanceof TutorError) {
        setError(err.message);
        if (err.status === 429 && err.code === 'quota') setRemaining(0);
      } else {
        setError('The tutor is unreachable right now. Check your connection and try again.');
      }
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button type="button" className="tutor-fab" onClick={() => setOpen(true)} aria-expanded={false} aria-haspopup="dialog">
          <Icon name="chat" size={14} />
          Ask the tutor
        </button>
      )}

      {open && (
        <section className="tutor" role="dialog" aria-label="Course tutor">
          <header className="tutor-head">
            <span className="tutor-mark">
              <Icon name="chat" size={12} />
            </span>
            <span className="tutor-title">Tutor</span>
            <span className="tutor-where">
              {lesson.title} · {step + 1}/{lesson.steps.length}
            </span>
            <button type="button" className="tutor-close" onClick={() => setOpen(false)} aria-label="Close tutor">
              <Icon name="close" size={12} />
            </button>
          </header>

          <div className="tutor-log" ref={logRef} role="log" aria-live="polite">
            {entries.length === 0 && (
              <div className="tutor-empty">
                <p>Ask about the step you are on. The tutor can also move you through the lab.</p>
                <div className="tutor-suggest">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="tutor-chip"
                      onClick={() => void send(suggestion)}
                      disabled={busy}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {entries.map((entry) =>
              entry.role === 'note' ? (
                <div key={entry.id} className="tutor-msg" data-role="note">
                  {entry.text}
                </div>
              ) : (
                <div key={entry.id} className="tutor-msg" data-role={entry.role}>
                  {entry.text || (entry.role === 'assistant' && busy ? '…' : '')}
                </div>
              ),
            )}

            {error && (
              <p className="tutor-err" role="alert">
                {error}
              </p>
            )}
          </div>

          <form
            className="tutor-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <textarea
              ref={inputRef}
              className="tutor-input"
              rows={1}
              value={draft}
              maxLength={1200}
              placeholder="Ask about this step…"
              aria-label="Your question"
              disabled={busy}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(draft);
                }
              }}
            />
            <button type="submit" className="tutor-send" disabled={busy || !draft.trim()} aria-label="Send question">
              <Icon name="send" size={13} />
            </button>
          </form>

          <div className="tutor-foot">
            <span>
              {busy
                ? 'Thinking…'
                : remaining !== null
                  ? `${remaining} message${remaining === 1 ? '' : 's'} left today`
                  : 'Grounded in all 40 lessons'}
            </span>
            <span>Enter to send · Esc to close</span>
          </div>
        </section>
      )}
    </>
  );
}

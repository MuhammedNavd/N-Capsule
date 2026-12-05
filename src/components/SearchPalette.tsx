import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ALL_LESSONS } from '../data/lessons';
import { Icon } from './Icon';

type Props = {
  onClose: () => void;
  onPick: (lessonId: string, stepIndex: number) => void;
};

type Entry = { lessonId: string; lessonTitle: string; stepIndex: number; label: string; text: string };

export function SearchPalette({ onClose, onPick }: Props) {
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      const target = restoreRef.current;
      if (target && target.isConnected) target.focus();
    };
  }, []);

  const entries: Entry[] = useMemo(() => {
    const out: Entry[] = [];
    for (const l of ALL_LESSONS) {
      out.push({
        lessonId: l.id,
        lessonTitle: l.title,
        stepIndex: 0,
        label: l.title,
        text: `${l.title} ${l.blurb}`,
      });
      l.steps.forEach((s, i) => {
        out.push({
          lessonId: l.id,
          lessonTitle: l.title,
          stepIndex: i,
          label: s.title,
          text: `${s.title} ${s.short} ${s.lead} ${s.points.join(' ')} ${s.metrics.map((m) => m.value).join(' ')}`,
        });
      });
    }
    return out;
  }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return entries.filter((e) => e.stepIndex === 0);
    return entries.filter((e) => e.text.toLowerCase().includes(needle)).slice(0, 24);
  }, [entries, q]);

  useEffect(() => setCursor(0), [q]);

  useEffect(() => {
    resultsRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const pick = (e: Entry) => {
    onPick(e.lessonId, e.stepIndex);
    onClose();
  };

  // The palette is modal: keep Tab inside it and expose the arrow-key cursor.
  const trapFocus = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('input, button')].filter(
      (el) => !el.hasAttribute('disabled') && el.tabIndex >= 0,
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const activeId = results.length ? `palette-opt-${Math.min(cursor, results.length - 1)}` : undefined;

  return (
    <div className="palette-scrim" onClick={onClose} role="dialog" aria-modal="true" aria-label="Search N-Capsule">
      <div className="palette" onClick={(ev) => ev.stopPropagation()} onKeyDown={trapFocus}>
        <div className="palette-input">
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            value={q}
            placeholder="Search lessons, steps, concepts, numbers…"
            aria-label="Search lessons, steps and concepts"
            aria-controls="palette-list"
            aria-activedescendant={activeId}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, results.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              }
              if (e.key === 'Enter' && results[cursor]) pick(results[cursor]);
            }}
          />
          <button className="palette-esc" onClick={onClose}>
            esc
          </button>
        </div>
        <div className="palette-results" role="listbox" id="palette-list" aria-label="Search results" ref={resultsRef}>
          {results.length === 0 && <div className="palette-empty">No match. Try “TLS”, “540”, “index” or “p95”.</div>}
          {results.map((e, i) => (
            <button
              key={`${e.lessonId}-${e.stepIndex}-${e.label}`}
              id={`palette-opt-${i}`}
              role="option"
              aria-selected={i === cursor}
              tabIndex={-1}
              className="palette-row"
              data-active={i === cursor}
              onMouseEnter={() => setCursor(i)}
              onClick={() => pick(e)}
            >
              <span className="pr-label">{e.label}</span>
              <span className="pr-meta">
                {e.stepIndex > 0 ? `Step ${e.stepIndex + 1} · ` : ''}
                {e.lessonTitle}
              </span>
              <Icon name="arrow-right" size={13} />
            </button>
          ))}
        </div>
        <div className="palette-foot">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span className="mono-dim">N-Capsule</span>
        </div>
      </div>
    </div>
  );
}

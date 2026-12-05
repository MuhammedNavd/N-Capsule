import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_LESSONS, lessonKey } from '../data/lessons';
import { Icon } from './Icon';

type Hit = {
  lessonId: string;
  stepIndex: number;
  lessonTitle: string;
  num: string;
  stepTitle: string;
  short: string;
  snippet: string;
  tone: string;
};

type Props = { onClose: () => void; onPick: (lessonId: string, stepIndex: number) => void };

export function SearchPalette({ onClose, onPick }: Props) {
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreTo.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => restoreTo.current?.focus?.();
  }, []);

  // Keep keyboard focus inside the dialog while it is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
        'input, button, [href], [tabindex]:not([tabindex="-1"])'
      );
      if (!nodes || nodes.length === 0) return;
      const list = [...nodes].filter((n) => !n.hasAttribute('disabled'));
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) {
      return ALL_LESSONS.map((l) => ({
        lessonId: l.id,
        stepIndex: 0,
        lessonTitle: l.title,
        num: l.num,
        stepTitle: l.steps[0].title,
        short: l.steps[0].short,
        snippet: l.blurb,
        tone: l.tone,
      }));
    }
    const out: Hit[] = [];
    for (const l of ALL_LESSONS) {
      for (let i = 0; i < l.steps.length; i++) {
        const s = l.steps[i];
        const hay = `${l.title} ${s.title} ${s.short} ${s.lead} ${s.points.join(' ')} ${s.kicker}`.toLowerCase();
        if (!hay.includes(needle)) continue;
        out.push({
          lessonId: l.id,
          stepIndex: i,
          lessonTitle: l.title,
          num: l.num,
          stepTitle: s.title,
          short: s.short,
          snippet: s.lead,
          tone: l.tone,
        });
        if (out.length >= 40) return out;
      }
    }
    return out;
  }, [q]);

  useEffect(() => setCursor(0), [q]);

  const pick = (h: Hit) => {
    onPick(h.lessonId, h.stepIndex);
    onClose();
  };

  const active = hits[Math.min(cursor, Math.max(hits.length - 1, 0))];

  return (
    <div className="palette-wrap" role="dialog" aria-modal="true" aria-label="Search lessons and concepts" ref={dialogRef}>
      <button className="palette-scrim" aria-label="Close search" onClick={onClose} tabIndex={-1} />
      <div className="panel palette">
        <div className="palette-input">
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search lessons & concepts…"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-autocomplete="list"
            aria-activedescendant={active ? `hit-${active.lessonId}-${active.stepIndex}` : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, hits.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              }
              if (e.key === 'Enter' && active) {
                e.preventDefault();
                pick(active);
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <kbd>ESC</kbd>
        </div>

        <div className="palette-results" id="palette-results" role="listbox" aria-label="Results">
          {hits.length === 0 && (
            <div className="palette-empty">
              Nothing matches “{q}”. Try <b>cache</b>, <b>replica</b> or <b>round trip</b>.
            </div>
          )}
          {hits.map((h, i) => (
            <button
              key={`${h.lessonId}-${h.stepIndex}-${i}`}
              id={`hit-${h.lessonId}-${h.stepIndex}`}
              role="option"
              aria-selected={i === cursor}
              className="hit"
              data-active={i === cursor}
              onMouseEnter={() => setCursor(i)}
              onClick={() => pick(h)}
            >
              <span className={`swatch tone-${h.tone}`} />
              <span className="hit-body">
                <span className="hit-title">
                  <b>
                    {h.num} · {h.lessonTitle}
                  </b>
                  <i>{h.short}</i>
                </span>
                <span className="hit-snippet">{h.snippet}</span>
              </span>
              <span className="hit-go">
                <Icon name="arrow-right" size={13} />
              </span>
            </button>
          ))}
        </div>

        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span className="palette-count">{hits.length} results</span>
        </div>
      </div>
    </div>
  );
}

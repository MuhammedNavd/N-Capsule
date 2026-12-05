import { useEffect, useRef, useState } from 'react';
import type { ModuleGroup } from '../types';
import { lessonKey, TOTAL_STEPS } from '../data/lessons';
import { Icon } from './Icon';

type Props = {
  modules: ModuleGroup[];
  lessonId: string;
  completed: Set<string>;
  onSelectLesson: (lessonId: string) => void;
  onClose?: () => void;
};

export function CourseSidebar({ modules, lessonId, completed, onSelectLesson, onClose }: Props) {
  const done = completed.size;
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  const activeModuleId = modules.find((m) => m.lessons.some((l) => l.id === lessonId))?.id ?? modules[0]?.id ?? null;
  const [openModuleId, setOpenModuleId] = useState<string | null>(activeModuleId);
  const [stepsOpen, setStepsOpen] = useState(true);

  // Opening a lesson from search or a URL also opens its module; the other
  // modules stay closed so the course list never turns into a long wall.
  useEffect(() => {
    setOpenModuleId(activeModuleId);
  }, [activeModuleId]);

  // Picking a lesson always reveals its steps, even if the previous one was
  // collapsed by hand.
  useEffect(() => {
    setStepsOpen(true);
  }, [lessonId]);

  // Keep the selected lesson in view when it is opened from search or a URL,
  // without fighting the user’s own scrolling when it is already visible.
  useEffect(() => {
    const box = scrollRef.current;
    const el = activeRef.current;
    if (!box || !el || el.closest('[hidden]')) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < b.top + 8) box.scrollTop -= b.top + 8 - r.top;
    else if (r.bottom > b.bottom - 8) box.scrollTop += r.bottom - (b.bottom - 8);
  }, [lessonId, openModuleId]);

  return (
    <aside className="panel sidebar" aria-label="Course">
      <div className="sidebar-head">
        <span className="panel-title">Course</span>
        <span className="tiny">{TOTAL_STEPS} steps</span>
        {onClose && (
          <button className="sidebar-close" onClick={onClose} aria-label="Close course list">
            <Icon name="close" size={14} />
          </button>
        )}
      </div>

      <div className="course-scroll" ref={scrollRef}>
        {modules.map((m) => {
          const moduleKeys = m.lessons.flatMap((l) => l.steps.map((s) => lessonKey(l.id, s.id)));
          const moduleDone = moduleKeys.filter((k) => completed.has(k)).length;
          const isOpen = m.id === openModuleId;
          return (
            <section className={`module${isOpen ? ' is-open' : ''}`} key={m.id}>
              <button
                type="button"
                className="module-head"
                aria-expanded={isOpen}
                aria-controls={`module-lessons-${m.id}`}
                onClick={() => setOpenModuleId(isOpen ? null : m.id)}
              >
                <span className={`swatch tone-${m.tone}`} />
                <span className="module-num">{m.num}.</span>
                <span className="module-title">{m.title}</span>
                <span className="module-count">
                  {moduleDone}/{moduleKeys.length}
                </span>
                <span className="module-chevron">
                  <Icon name="chevron-down" size={12} stroke={2.3} />
                </span>
              </button>

              <div className="module-lessons" id={`module-lessons-${m.id}`} hidden={!isOpen}>
                {m.lessons.map((l) => {
                    const active = l.id === lessonId;
                    const lDone = l.steps.filter((s) => completed.has(lessonKey(l.id, s.id))).length;
                    return (
                      <div key={l.id} ref={active ? activeRef : undefined} className={`lesson-group${active ? ' is-active' : ''}`}>
                        <div className="lesson-head" data-active={active}>
                          <button className="lesson-row" data-active={active} onClick={() => onSelectLesson(l.id)}>
                            <span className="lesson-title">{l.title}</span>
                            <span className="lesson-count">
                              {lDone}/{l.steps.length}
                            </span>
                          </button>
                          {active && (
                            <button
                              type="button"
                              className="steps-toggle"
                              aria-expanded={stepsOpen}
                              aria-controls={`lesson-steps-${l.id}`}
                              aria-label={stepsOpen ? `Collapse steps for ${l.title}` : `Expand steps for ${l.title}`}
                              title={stepsOpen ? 'Collapse steps' : 'Expand steps'}
                              onClick={() => setStepsOpen((open) => !open)}
                            >
                              <Icon name="chevron-down" size={11} stroke={2.4} />
                            </button>
                          )}
                        </div>
                        {active && (
                          <div className="step-list" id={`lesson-steps-${l.id}`} hidden={!stepsOpen}>
                            {l.steps.map((s, i) => {
                              const isDone = completed.has(lessonKey(l.id, s.id));
                              return (
                                <div className="step-row" key={s.id} data-done={isDone}>
                                  <span className="step-check">
                                    {isDone ? <Icon name="check" size={10} stroke={2.6} /> : <i style={{ background: `var(--tone-${l.tone})` }} />}
                                  </span>
                                  <span className="step-name">{s.short}</span>
                                  <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="sidebar-foot">
        <div className="progress-head">
          <span>Progress</span>
          <span>
            {done} / {TOTAL_STEPS}
          </span>
        </div>
        <div className="progress-bar">
          <i style={{ width: `${Math.round((done / TOTAL_STEPS) * 100)}%` }} />
        </div>
        <div className="key-hint" aria-hidden="true">
          <span><kbd>←</kbd><kbd>→</kbd> steps</span>
          <span><kbd>space</kbd> play</span>
          <span><kbd>ctrl</kbd><kbd>k</kbd> search</span>
        </div>
      </div>
    </aside>
  );
}

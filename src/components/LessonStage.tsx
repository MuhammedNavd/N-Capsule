import { useEffect, useRef, useState } from 'react';
import type { FlatLesson } from '../data/lessons';
import { lessonKey } from '../data/lessons';
import { Diagram } from './Diagram';
import { Icon } from './Icon';

type Props = {
  lesson: FlatLesson;
  initialStep: number;
  completed: Set<string>;
  onComplete: (stepId: string) => void;
  onStepChange: (index: number, push?: boolean) => void;
};

export function LessonStage({ lesson, initialStep, completed, onComplete, onStepChange }: Props) {
  const [index, setIndex] = useState(() => Math.min(Math.max(initialStep, 0), lesson.steps.length - 1));
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const step = lesson.steps[index];
  const progressRef = useRef(0);
  const pushNext = useRef(false);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;

  useEffect(() => {
    onStepChange(index, pushNext.current ? true : undefined);
    pushNext.current = false;
  }, [index, onStepChange]);

  useEffect(() => {
    setProgress(0);
    progressRef.current = 0;
  }, [index, lesson.id]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let lastPaint = last - 34;
    const duration = step.hold ?? 4600;

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const next = progressRef.current + dt / duration;
      if (next >= 1) {
        progressRef.current = 1;
        setProgress(1);
        doneRef.current(step.id);
        if (index < lesson.steps.length - 1) {
          setIndex((i) => i + 1);
          setPlaying(true);
        } else {
          setPlaying(false);
        }
        return;
      }
      progressRef.current = next;
      // 60 fps timers only need a ~30 fps repaint; the clock stays exact.
      if (now - lastPaint >= 33) {
        lastPaint = now;
        setProgress(next);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, index, lesson.id, step.id, step.hold]);

  const go = (to: number) => {
    const next = Math.min(Math.max(to, 0), lesson.steps.length - 1);
    setProgress(0);
    progressRef.current = 0;
    if (next === index) return;
    pushNext.current = true;
    setIndex(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === ' ' && tag === 'BUTTON') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(index + 1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
      }
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index]);

  const isDone = completed.has(lessonKey(lesson.id, step.id));

  return (
    <div className="lesson-view">
      <section className="panel stage-main">
        <header className="stage-head">
          <div className="stage-kicker">
            <span className="dot-mark" />
            <span className="kicker">{step.kicker}</span>
          </div>
          <div className="stage-actions">
            <button className="btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous step">
              <Icon name="chevron-left" size={13} />
            </button>
            <button
              className="btn"
              onClick={() => {
                setProgress(0);
                progressRef.current = 0;
                setPlaying(true);
              }}
            >
              <Icon name="replay" size={13} /> Replay
            </button>
            <button className="btn btn--solid" onClick={() => setPlaying((p) => !p)}>
              <Icon name={playing ? 'pause' : 'play'} size={13} /> {playing ? 'Pause' : 'Play'}
            </button>
            <button className="btn" onClick={() => go(index + 1)} disabled={index === lesson.steps.length - 1} aria-label="Next step">
              <Icon name="chevron-right" size={13} />
            </button>
          </div>
        </header>

        <div className="brief">
          <div className="brief-main">
            <h2>{step.title}</h2>
            <p>{step.lead}</p>
          </div>
          <div className="brief-tag">
            <span className="kicker">step</span>
            <b>
              {String(index + 1).padStart(2, '0')}
              <i>/{String(lesson.steps.length).padStart(2, '0')}</i>
            </b>
          </div>
        </div>

        <div className="stage-body">
          <div className="canvas-pane">
            <Diagram active={step.edges} focus={step.focus} progress={progress} running={playing} scene={lesson.scene} />
          </div>
          <aside className="rail">
            <div className="rail-block">
              <h3>What happens</h3>
              <ul className="points">
                {step.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="rail-block">
              <h3>Numbers</h3>
              <div className="metrics">
                {step.metrics.map((m) => (
                  <div className="metric" key={m.label}>
                    <span>{m.label}</span>
                    <b>{m.value}</b>
                  </div>
                ))}
              </div>
            </div>
            <div className={`rail-note${isDone ? ' is-done' : ''}`}>
              <Icon name={isDone ? 'check' : 'flag'} size={13} />
              <span>{isDone ? 'Step complete — replay anytime.' : 'Playing. Pause to read the diagram.'}</span>
            </div>
          </aside>
        </div>

        <footer className="stage-foot">
          <div className="legend">
            <span>
              <i className="dot dot--hot" /> request in flight
            </span>
            <span>
              <i className="dot dot--line" /> idle path
            </span>
          </div>
          <div className="foot-gauge">
            <span className="clock">t = {step.clock}</span>
            <div className="mini-bar">
              <i style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <span className={`status${playing ? ' is-live' : ''}`}>{playing ? 'Running' : 'Paused'}</span>
          </div>
        </footer>
      </section>

      <nav className="panel timeline" aria-label="Steps in this lesson">
        <div className="timeline-head">
          <span>In this lesson</span>
          <span className="tl-head-right">
            <span className="kb-hint" aria-hidden="true">← → steps · space play</span>
            <span>
              Step {index + 1} of {lesson.steps.length}
            </span>
          </span>
        </div>
        <div className="timeline-track">
          {lesson.steps.map((s, i) => {
            const state = i === index ? 'active' : completed.has(lessonKey(lesson.id, s.id)) || i < index ? 'done' : 'todo';
            return (
              <button key={s.id} className="tl-item" data-state={state} onClick={() => go(i)} title={s.title}>
                <span className="tl-dot">{state === 'done' ? <Icon name="check" size={12} /> : i + 1}</span>
                <span className="tl-label">{s.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

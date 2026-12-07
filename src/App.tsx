import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { CourseSidebar } from './components/CourseSidebar';
import { LessonStage } from './components/LessonStage';
import { SearchPalette } from './components/SearchPalette';
import { Simulator } from './components/Simulator';
import { TutorPanel } from './components/TutorPanel';
import { ALL_LESSONS, MODULES, findLesson, lessonKey } from './data/lessons';
import { DEFAULT_CONFIG, parseConfig, serializeConfig, type SimConfig } from './lib/model';

// Progress belongs to the visit, not to the browser. `localStorage` is shared by
// every window of a profile (and by a private session that is still open), so a
// link opened in another tab or window would inherit someone else's course
// completion. `sessionStorage` is scoped to one tab: a shared link, a new window
// or a private window starts at zero, and that tab keeps tracking from there.
const PROGRESS_KEY = 'ncapsule.progress.v2';
const THEME_KEY = 'ncapsule.theme';

type Mode = 'learn' | 'sim';

// Storage can be unavailable (private mode, blocked cookies); the lab still works.
function getStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore quota or privacy-mode failures */
  }
}

function getSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function setSession(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* ignore quota or privacy-mode failures */
  }
}

function readTheme(): 'light' | 'dark' {
  const saved = getStored(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readProgress(): Set<string> {
  try {
    const raw = getSession(PROGRESS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

type Route = { mode: Mode; lessonId: string; step: number; cfg: SimConfig };

function readRoute(): Route {
  const fallback: Route = { mode: 'learn', lessonId: ALL_LESSONS[0].id, step: 0, cfg: { ...DEFAULT_CONFIG } };
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash) return fallback;
  const [path, query] = hash.split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'n-capsule') return fallback;
  if (parts[1] === 'sim') {
    return { ...fallback, mode: 'sim', cfg: parseConfig(query) ?? { ...DEFAULT_CONFIG } };
  }
  if (parts[1] === 'learn') {
    const lessonId = findLesson(parts[2] ?? '').id;
    const lesson = findLesson(lessonId);
    const step = Math.min(Math.max(Number(parts[3] ?? '1') - 1 || 0, 0), lesson.steps.length - 1);
    return { ...fallback, lessonId, step };
  }
  return fallback;
}

export default function App() {
  const initial = useRef<Route>(readRoute());
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);
  const [mode, setMode] = useState<Mode>(initial.current.mode);
  const [lessonId, setLessonId] = useState(initial.current.lessonId);
  const [step, setStep] = useState(initial.current.step);
  const [stageKey, setStageKey] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(readProgress);
  const [cfg, setCfg] = useState<SimConfig>(initial.current.cfg);
  const [palette, setPalette] = useState(false);
  const [courseOpen, setCourseOpen] = useState(false);
  const pendingPush = useRef(false);
  const lastLearn = useRef({ lessonId: initial.current.lessonId, step: initial.current.step });

  const lesson = findLesson(lessonId);

  useEffect(() => {
    if (mode === 'learn') lastLearn.current = { lessonId, step };
  }, [mode, lessonId, step]);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setCourseOpen(false);
    if (next === 'learn') {
      setLessonId(lastLearn.current.lessonId);
      setStep(lastLearn.current.step);
      setStageKey((k) => k + 1);
      pendingPush.current = true;
    }
    setMode(next);
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    setStored(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const hash =
      mode === 'sim' ? `#/n-capsule/sim?${serializeConfig(cfg)}` : `#/n-capsule/learn/${lessonId}/${step + 1}`;
    if (window.location.hash === hash) {
      pendingPush.current = false;
      return;
    }
    // Lessons and explicit step jumps get real history entries (Back works);
    // autoplay and simulator slider tweaks replace instead of flooding history.
    if (pendingPush.current) window.history.pushState(null, '', hash);
    else window.history.replaceState(null, '', hash);
    pendingPush.current = false;
  }, [mode, lessonId, step, cfg]);

  useEffect(() => {
    const onHash = () => {
      const r = readRoute();
      setMode(r.mode);
      setLessonId(r.lessonId);
      setStep(r.step);
      setCfg(r.cfg);
      setStageKey((k) => k + 1);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(true);
      }
      if (e.key === 'Escape') {
        setPalette(false);
        setCourseOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const complete = useCallback((stepId: string) => {
    setCompleted((prev) => {
      const key = lessonKey(lessonId, stepId);
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      setSession(PROGRESS_KEY, JSON.stringify([...next]));
      return next;
    });
  }, [lessonId]);

  const onStepChange = useCallback((index: number, push?: boolean) => {
    if (push !== undefined) pendingPush.current = push;
    setStep(index);
  }, []);

  const selectLesson = (id: string) => {
    pendingPush.current = true;
    setMode('learn');
    setLessonId(id);
    setStep(0);
    setStageKey((k) => k + 1);
    setCourseOpen(false);
  };

  const jumpTo = (id: string, index: number) => {
    pendingPush.current = true;
    setMode('learn');
    setLessonId(id);
    setStep(index);
    setStageKey((k) => k + 1);
    setCourseOpen(false);
  };

  return (
    <div className="app">
      <Header
        mode={mode}
        onMode={switchMode}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSearch={() => setPalette(true)}
        onCourse={() => setCourseOpen(true)}
      />

      <main
        className={`shell${mode === 'sim' ? ' shell--wide' : ''}${
          mode === 'learn' && courseOpen ? ' shell--course-open' : ''
        }`}
      >
        {mode === 'learn' && courseOpen && (
          <button className="sidebar-scrim" aria-label="Close course drawer" onClick={() => setCourseOpen(false)} />
        )}
        {mode === 'learn' && (
          <CourseSidebar
            modules={MODULES}
            lessonId={lessonId}
            completed={completed}
            onSelectLesson={selectLesson}
            onClose={() => setCourseOpen(false)}
          />
        )}

        <div className="work">
          {mode === 'learn' ? (
            <LessonStage
              key={`${lessonId}:${stageKey}`}
              lesson={lesson}
              initialStep={step}
              completed={completed}
              onComplete={complete}
              onStepChange={onStepChange}
            />
          ) : (
            <Simulator cfg={cfg} setCfg={setCfg} />
          )}
        </div>
      </main>

      {palette && <SearchPalette onClose={() => setPalette(false)} onPick={jumpTo} />}
      <TutorPanel lessonId={lessonId} step={step} onJump={jumpTo} />
    </div>
  );
}

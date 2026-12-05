import { TOTAL_STEPS } from '../data/lessons';
import { Icon } from './Icon';

type Props = {
  mode: 'learn' | 'sim';
  onMode: (m: 'learn' | 'sim') => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSearch: () => void;
  onCourse: () => void;
};

export function Header({ mode, onMode, theme, onToggleTheme, onSearch, onCourse }: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="34" height="34">
            <g transform="rotate(-38 24 24)">
              <rect x="8" y="16.5" width="32" height="15" rx="7.5" fill="none" stroke="currentColor" strokeWidth="2.6" />
              <path d="M18 31.5l12-15" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <circle cx="36" cy="11" r="2.6" fill="var(--rust)" />
            <path d="M36 4.5v1.8M42.5 11h-1.8M39.8 7.2l-1.2 1.2" stroke="var(--rust)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <div className="brand-text">
          <h1>N-Capsule</h1>
          <p>from keypress to full page</p>
        </div>
      </div>

      <button className="btn btn--course" onClick={onCourse} aria-label="Open course list">
        <Icon name="menu" size={14} />
        <span>Course</span>
      </button>

      <div className="seg" role="tablist" aria-label="Mode">
        <button role="tab" aria-selected={mode === 'learn'} data-active={mode === 'learn'} onClick={() => onMode('learn')}>
          Learn
        </button>
        <button role="tab" aria-selected={mode === 'sim'} data-active={mode === 'sim'} onClick={() => onMode('sim')}>
          Simulator
        </button>
      </div>

      <div className="topbar-right">
        <span className="lesson-count">
          <b>{TOTAL_STEPS}</b> steps
        </span>
        <button className="search" onClick={onSearch} aria-label="Search lessons and concepts">
          <Icon name="search" size={14} />
          <span className="search-label">Search lessons &amp; concepts…</span>
          <kbd>CTRL K</kbd>
        </button>
        <button className="btn btn--theme" onClick={onToggleTheme} aria-label="Toggle color theme">
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  );
}

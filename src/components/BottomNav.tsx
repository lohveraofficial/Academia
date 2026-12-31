import type { AppTab } from '../types/academia';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  streakCount: number;
  todayLit: boolean;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  streakCount,
  todayLit,
}: BottomNavProps) {
  const isDark = activeTab === 'streak';

  return (
    <nav className="bottom-nav-wrap" aria-label="Primary navigation">
      <div className={`bottom-nav-pill ${isDark ? 'is-dark' : ''}`} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'focus'}
          className={`bottom-nav-tab ${activeTab === 'focus' ? 'is-active' : ''}`}
          onClick={() => onSelectTab('focus')}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Focus</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dashboard'}
          className={`bottom-nav-tab ${activeTab === 'dashboard' ? 'is-active' : ''}`}
          onClick={() => onSelectTab('dashboard')}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="9" rx="2" />
            <rect x="14" y="3" width="7" height="5" rx="2" />
            <rect x="14" y="12" width="7" height="9" rx="2" />
            <rect x="3" y="16" width="7" height="5" rx="2" />
          </svg>
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'streak'}
          className={`bottom-nav-tab ${activeTab === 'streak' ? 'is-active' : ''}`}
          onClick={() => onSelectTab('streak')}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={todayLit || isDark ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ color: todayLit ? '#f25c19' : undefined }}
          >
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
          <span>Streak</span>
          <span className="nav-streak-badge" title={`${streakCount}-day streak`}>
            {streakCount}
          </span>
        </button>
      </div>
    </nav>
  );
}

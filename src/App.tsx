import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { FocusView, type FocusIncomingTarget } from './components/FocusView';
import { StreakHearth } from './components/StreakHearth';
import { AcademiaProvider, useAcademiaStore } from './store/useAcademiaStore';
import type { AppTab, RollableTopic, ThemeSubjectKey } from './types/academia';

const THEME_BG_HEX: Record<ThemeSubjectKey, string> = {
  all: '#f6f4fa',
  science: '#f3f7f4',
  sst: '#faf5ef',
  math: '#f3f6fb',
  english: '#fbf4f7',
  hindi: '#fbf8f0',
  it: '#f2f8f8',
};

function AcademiaAppShell() {
  const {
    state,
    todayStreakLit,
    pendingIgnition,
    clearPendingIgnition,
    setFocusSubject,
  } = useAcademiaStore();

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window === 'undefined') return 'focus';
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab === 'dashboard' || tab === 'streak' || tab === 'focus') return tab;
    return 'focus';
  });

  const focusSubject = state.focusSubject;
  const [dashboardSubject, setDashboardSubject] = useState<ThemeSubjectKey>('all');
  const [incomingTarget, setIncomingTarget] = useState<FocusIncomingTarget | null>(null);
  const [quickRollTrigger, setQuickRollTrigger] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const params = new URLSearchParams(window.location.search);
    return params.get('quickroll') === '1' ? 1 : 0;
  });
  const [isShuffling, setIsShuffling] = useState(false);

  const activeSubjectTheme: ThemeSubjectKey =
    activeTab === 'dashboard' ? dashboardSubject : focusSubject;

  // Keep browser status-bar theme-color synced with active tab / subject theme
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    if (activeTab === 'streak' || pendingIgnition) {
      meta.setAttribute('content', '#141414');
    } else {
      meta.setAttribute('content', THEME_BG_HEX[activeSubjectTheme] || '#f3f7f4');
    }
  }, [activeTab, activeSubjectTheme, pendingIgnition]);

  // Clean quickroll query parameter once triggered so reloads don't repeat unexpectedly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('quickroll')) {
      url.searchParams.delete('quickroll');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  const handleLaunchTopicFromDashboard = useCallback(
    (topic: RollableTopic, options?: { isReCheck?: boolean; autoStartWizard?: boolean }) => {
      setFocusSubject(topic.themeKey);
      setIncomingTarget({
        topic,
        isReCheck: options?.isReCheck,
        autoStartWizard: options?.autoStartWizard ?? true,
        nonce: Date.now(),
      });
      setActiveTab('focus');
    },
    [setFocusSubject]
  );

  const handleClearIncomingTarget = useCallback(() => {
    setIncomingTarget(null);
  }, []);

  const handleConsumeQuickRoll = useCallback(() => {
    setQuickRollTrigger(0);
  }, []);

  return (
    <div
      className={`app-shell ${activeTab === 'streak' ? 'is-hearth' : ''} ${
        isShuffling ? 'is-shuffling' : ''
      }`}
      data-subject={activeSubjectTheme}
    >
      {activeTab !== 'streak' && <div className="ambient-wash" aria-hidden="true" />}

      {activeTab === 'streak' ? (
        <StreakHearth
          mode="tab"
          onGoToFocus={() => {
            setActiveTab('focus');
          }}
        />
      ) : (
        <main
          className={`app-column ${activeTab === 'dashboard' ? 'is-dashboard-wide' : ''}`}
        >
          {activeTab === 'focus' && (
            <FocusView
              subjectTheme={focusSubject}
              onSubjectThemeChange={setFocusSubject}
              incomingTarget={incomingTarget}
              onClearIncomingTarget={handleClearIncomingTarget}
              quickRollTrigger={quickRollTrigger}
              onConsumeQuickRoll={handleConsumeQuickRoll}
              onShufflingChange={setIsShuffling}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              subjectTheme={dashboardSubject}
              onSubjectThemeChange={setDashboardSubject}
              onLaunchTopic={handleLaunchTopicFromDashboard}
            />
          )}
        </main>
      )}

      {/* Persistent 3-Tab Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        streakCount={state.streak.current}
        todayLit={todayStreakLit}
      />

      {/* Automatic Full-Screen Obsidian Real-Fire Streak Ignition Celebration Overlay */}
      {pendingIgnition && (
        <StreakHearth
          mode="overlay"
          ignitionEvent={pendingIgnition}
          onDismissOverlay={clearPendingIgnition}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <AcademiaProvider>
      <AcademiaAppShell />
    </AcademiaProvider>
  );
}

export default App;

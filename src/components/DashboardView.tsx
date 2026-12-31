import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildPromptForTopic, getTopicsBySubjectTheme } from '../data/rollablePool';
import { useAcademiaStore } from '../store/useAcademiaStore';
import {
  DASHBOARD_DROPDOWN_ORDER,
  ORDERED_SUBJECT_THEMES,
  SUBJECT_THEME_MAP,
  SubjectIcon,
  SubjectWatermark,
  subjectKeyToThemeKey,
} from '../theme/subjects';
import type { MistakeVaultEntry, RollableTopic, ThemeSubjectKey } from '../types/academia';

interface DashboardViewProps {
  subjectTheme: ThemeSubjectKey;
  onSubjectThemeChange: (next: ThemeSubjectKey) => void;
  onLaunchTopic: (topic: RollableTopic, options?: { isReCheck?: boolean; autoStartWizard?: boolean }) => void;
}

type DrawerTab = 'weak_due' | 'conceptual' | 'keyword' | 'presentation';

interface ToastState {
  message: string;
  undoMistakeId?: string;
}

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~226.19

export function DashboardView({
  subjectTheme,
  onSubjectThemeChange,
  onLaunchTopic,
}: DashboardViewProps) {
  const {
    state,
    getProgress,
    getDisplayStatus,
    computeSubjectMetrics,
    computePillarAverages,
    setMistakeFixed,
    toggleSimulateSevenDays,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
  } = useAcademiaStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('weak_due');
  const [clearingIds, setClearingIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [displayedScore, setDisplayedScore] = useState(0);
  const [dragTranslateY, setDragTranslateY] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [bottomFadeOpacity, setBottomFadeOpacity] = useState(1);

  const displayedScoreRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const dragMetaRef = useRef({ startY: 0, deltaY: 0, active: false, didDrag: false });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Scroll-responsive bottom fade: full ~35% atmospheric fade at top, dissolves cleanly as user scrolls down
  useEffect(() => {
    const updateScrollFade = () => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (maxScroll <= 16) {
        setBottomFadeOpacity(0);
        return;
      }
      const dissolveRange = Math.min(maxScroll * 0.85, 220);
      const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, dissolveRange)));
      setBottomFadeOpacity(Number((1 - progress).toFixed(3)));
    };

    updateScrollFade();
    const rafId = requestAnimationFrame(updateScrollFade);
    window.addEventListener('scroll', updateScrollFade, { passive: true });
    window.addEventListener('resize', updateScrollFade, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollFade);
      window.removeEventListener('resize', updateScrollFade);
    };
  }, [subjectTheme]);

  const metrics = useMemo(
    () => computeSubjectMetrics(subjectTheme),
    [computeSubjectMetrics, subjectTheme]
  );

  const pillars = useMemo(
    () => computePillarAverages(subjectTheme),
    [computePillarAverages, subjectTheme]
  );

  const meta = SUBJECT_THEME_MAP[subjectTheme];

  // Smooth cubic ease-out score counter (exact dashboard.html animation)
  useEffect(() => {
    const start = displayedScoreRef.current;
    const target = metrics.readiness;
    const diff = target - start;
    if (diff === 0) {
      setDisplayedScore(target);
      return;
    }
    const duration = 420;
    const t0 = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(start + diff * eased);
      setDisplayedScore(current);
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        displayedScoreRef.current = target;
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [metrics.readiness]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Escape closes popovers or drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, settingsOpen, drawerOpen]);

  const showToast = (message: string, undoMistakeId?: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undoMistakeId });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4200);
  };

  // Scoped Weak + 7-Day Re-Check items
  const attentionTopics = useMemo(() => {
    const items = getTopicsBySubjectTheme(subjectTheme);
    return items
      .map((topic) => ({
        topic,
        status: getDisplayStatus(topic.id),
        progress: getProgress(topic.id),
      }))
      .filter((entry) => entry.status === 'weak' || entry.status === 'recheck')
      .sort((a, b) => (a.status === 'weak' ? -1 : 1) - (b.status === 'weak' ? -1 : 1));
  }, [subjectTheme, getDisplayStatus, getProgress]);

  // Scoped open Mistake Vault entries
  const scopedOpenMistakes = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (m.fixed) return false;
      if (subjectTheme === 'all') return true;
      return subjectKeyToThemeKey(m.subject) === subjectTheme;
    });
  }, [state.mistakes, subjectTheme]);

  const conceptualMistakes = useMemo(
    () => scopedOpenMistakes.filter((m) => m.category === 'conceptual'),
    [scopedOpenMistakes]
  );
  const keywordMistakes = useMemo(
    () => scopedOpenMistakes.filter((m) => m.category === 'keyword'),
    [scopedOpenMistakes]
  );
  const trapMistakes = useMemo(
    () => scopedOpenMistakes.filter((m) => m.category === 'presentation'),
    [scopedOpenMistakes]
  );

  const totalAttentionAndVault = attentionTopics.length + scopedOpenMistakes.length;
  const isClear = attentionTopics.length === 0 && scopedOpenMistakes.length === 0;

  // Handle marking a logged mistake Fixed with clearing animation + Undo Toast
  const handleMarkMistakeFixed = (entry: MistakeVaultEntry) => {
    setClearingIds((prev) => new Set(prev).add(entry.id));
    window.setTimeout(() => {
      setMistakeFixed(entry.id, true);
      setClearingIds((prev) => {
        const next = new Set(prev);
        next.delete(entry.id);
        return next;
      });
      showToast('Marked fixed in Mistake Vault', entry.id);
    }, 190);
  };

  const handleCopyReCheckPrompt = async (topic: RollableTopic) => {
    const prompt = buildPromptForTopic(topic, { isReCheck: true });
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = prompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(`Copied 2-Q Re-Check prompt for ${topic.title}`);
  };

  // Export & Import JSON backup
  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSettingsOpen(false);
    showToast('Backup .json exported');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const res = importBackupJson(raw);
      setSettingsOpen(false);
      if (res.ok) {
        showToast('Backup restored successfully');
      } else {
        showToast(res.error || 'Invalid backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Pointer drag for Peek Drawer (exact swipe physics from dashboard.html)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragMetaRef.current = { startY: e.clientY, deltaY: 0, active: true, didDrag: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMetaRef.current.active) return;
    const delta = e.clientY - dragMetaRef.current.startY;
    dragMetaRef.current.deltaY = delta;
    if (Math.abs(delta) > 6) dragMetaRef.current.didDrag = true;

    const drawerHeight = drawerRef.current?.offsetHeight || 510;
    const closedOffset = drawerHeight - 66;
    const baseOffset = drawerOpen ? 0 : closedOffset;
    const nextY = Math.max(0, Math.min(closedOffset, baseOffset + delta));
    setDragTranslateY(nextY);
  };

  const finishDrag = () => {
    if (!dragMetaRef.current.active) return;
    const { didDrag, deltaY } = dragMetaRef.current;
    dragMetaRef.current.active = false;
    setIsDragging(false);
    setDragTranslateY(null);

    if (!didDrag) {
      if (menuOpen) setMenuOpen(false);
      if (settingsOpen) setSettingsOpen(false);
      setDrawerOpen((o) => !o);
      return;
    }

    if (drawerOpen) {
      setDrawerOpen(deltaY < 55);
    } else {
      setDrawerOpen(deltaY < -45);
    }
  };

  const ringOffset = RING_CIRCUMFERENCE * (1 - metrics.readiness / 100);
  const strongPct = metrics.total ? (metrics.revised / metrics.total) * 100 : 0;
  const attentionPct = metrics.total ? (metrics.attention / metrics.total) * 100 : 0;

  const activeMistakeList: MistakeVaultEntry[] =
    drawerTab === 'conceptual'
      ? conceptualMistakes
      : drawerTab === 'keyword'
        ? keywordMistakes
        : drawerTab === 'presentation'
          ? trapMistakes
          : [];

  return (
    <>
      {/* Top Controls: Subject Filter Dropdown + Settings/Backup Popover */}
      <section className="top-controls" aria-label="Dashboard subject filter and backup">
        <div className="dropdown-wrap">
          <button
            type="button"
            className="dropdown-trigger"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            onClick={() => {
              if (drawerOpen) setDrawerOpen(false);
              setSettingsOpen(false);
              setMenuOpen((o) => !o);
            }}
          >
            <span className="trigger-left">
              <span className="subject-badge-icon" aria-hidden="true">
                <SubjectIcon themeKey={subjectTheme} size={16} />
              </span>
              <span className="trigger-text">
                <span className="trigger-name">{meta.label}</span>
                <span className="trigger-count">
                  {metrics.total} targets · {metrics.readiness}% ready
                </span>
              </span>
            </span>
            <svg className="chevron-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          <div
            className={`dropdown-menu ${menuOpen ? 'is-open' : ''}`}
            role="listbox"
            aria-label="Choose a subject"
          >
            {DASHBOARD_DROPDOWN_ORDER.map((key) => {
              const m = SUBJECT_THEME_MAP[key];
              const subMetrics = computeSubjectMetrics(key);
              const selected = key === subjectTheme;
              return (
                <button
                  key={key}
                  type="button"
                  className="dropdown-option"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSubjectThemeChange(key);
                    setMenuOpen(false);
                  }}
                >
                  <span className="option-left">
                    <span className={`option-icon is-${key}`} aria-hidden="true">
                      <SubjectIcon themeKey={key} size={16} />
                    </span>
                    <span className="option-meta">
                      <span className="option-title">{m.label}</span>
                      <span className="option-sub">
                        {key === 'all' ? `${subMetrics.total} targets overall` : m.subtitle}
                      </span>
                    </span>
                  </span>
                  <span className="option-right">
                    <span className="option-score">{subMetrics.readiness}%</span>
                    <svg className="option-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings / Backup Popover Button */}
        <button
          type="button"
          className={`icon-btn ${settingsOpen ? 'is-active' : ''}`}
          aria-label="Backup and settings"
          aria-expanded={settingsOpen}
          title="Backup, restore & settings"
          onClick={() => {
            setMenuOpen(false);
            setSettingsOpen((o) => !o);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
          </svg>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          style={{ display: 'none' }}
        />

        {settingsOpen && (
          <div className="popover-panel" role="dialog" aria-label="Backup and settings">
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8 }}>
              Backup &amp; Engine Settings
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="dropdown-option"
                onClick={handleExportBackup}
              >
                <span style={{ fontSize: 13, fontWeight: 650 }}>Export Backup .json</span>
                <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700 }}>Download</span>
              </button>

              <button
                type="button"
                className="dropdown-option"
                onClick={() => fileInputRef.current?.click()}
              >
                <span style={{ fontSize: 13, fontWeight: 650 }}>Import Backup .json</span>
                <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700 }}>Restore</span>
              </button>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 11px',
                  borderRadius: 14,
                  background: state.simulateSevenDays ? 'var(--due-bg)' : 'var(--screen-bg)',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 650,
                }}
              >
                <span>Simulate 7+ Days (Re-Check)</span>
                <input
                  type="checkbox"
                  checked={state.simulateSevenDays}
                  onChange={toggleSimulateSevenDays}
                  style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                />
              </label>

              <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />

              <button
                type="button"
                className="dropdown-option"
                onClick={() => {
                  resetAllProgress('seed');
                  setSettingsOpen(false);
                  showToast('Sample CBSE progress restored');
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  Restore Demo Progress
                </span>
              </button>

              <button
                type="button"
                className="dropdown-option"
                onClick={() => {
                  if (window.confirm('Clear all Academia progress, mistakes, and streak history?')) {
                    resetAllProgress('empty');
                    setSettingsOpen(false);
                    showToast('All progress reset to zero');
                  }
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--weak-ink)' }}>
                  Reset All Progress
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {(menuOpen || settingsOpen) && (
        <div
          className="menu-scrim"
          aria-hidden="true"
          onClick={() => {
            setMenuOpen(false);
            setSettingsOpen(false);
          }}
        />
      )}

      {/* Main Dashboard Body (Responsive 1-col mobile, 2-col desktop) */}
      <div className="dashboard-body">
        {/* LEFT COLUMN: Hero Readiness Card + Pillar Strip */}
        <section className="hero-card" aria-live="polite">
          <div className="hero-watermark" aria-hidden="true">
            <SubjectWatermark themeKey={subjectTheme} />
          </div>

          <div className="hero-top">
            <div className="ring-wrap" aria-label={`Readiness score ${metrics.readiness}%`}>
              <svg className="ring-svg" viewBox="0 0 92 92">
                <circle className="ring-orbit" cx="46" cy="46" r="43" strokeWidth="1" />
                <circle className="ring-track" cx="46" cy="46" r={RING_RADIUS} />
                <circle
                  className="ring-progress"
                  cx="46"
                  cy="46"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
                  strokeDashoffset={ringOffset.toFixed(2)}
                />
              </svg>
              <div className="ring-center">
                <div className="ring-value">
                  <span>{displayedScore}</span>
                  <span className="pct">%</span>
                </div>
                <span className="ring-label">Ready</span>
              </div>
            </div>

            <div className="hero-copy">
              <span className="hero-eyebrow">Preparation Score</span>
              <h1 className="hero-title">{meta.label}</h1>
              <span className={`tier-pill ${metrics.tier.cls}`}>
                <span className="tier-dot" aria-hidden="true" />
                <span>{metrics.tier.label}</span>
              </span>
              <p className="hero-hint">
                {metrics.attention === 0 && metrics.left === 0
                  ? 'Every target mastered!'
                  : metrics.attention === 0
                    ? `No weak targets · ${metrics.unrevised} left to start`
                    : `${metrics.attention} ${metrics.attention === 1 ? 'target' : 'targets'} flagged for revision`}
              </p>
            </div>
          </div>

          {/* 3 Explicit Counters: Total / Revised / Left */}
          <div className="stats-grid" aria-label="Topic progress counts">
            <div className="stat-tile">
              <span className="stat-num">{metrics.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-tile is-revised">
              <span className="stat-num">{metrics.revised}</span>
              <span className="stat-label">Revised</span>
            </div>
            <div className="stat-tile">
              <span className="stat-num">{metrics.left}</span>
              <span className="stat-label">Left</span>
            </div>
          </div>

          {/* Segmented Progress Bar */}
          <div className="seg-section">
            <div
              className="seg-bar"
              role="img"
              aria-label={`${metrics.revised} strong, ${metrics.attention} weak or due, ${metrics.unrevised} unrevised out of ${metrics.total}`}
            >
              <div className="seg-fill is-strong" style={{ width: `${strongPct.toFixed(1)}%` }} />
              <div className="seg-fill is-attention" style={{ width: `${attentionPct.toFixed(1)}%` }} />
              <div className="seg-fill is-unrevised" />
            </div>
            <div className="seg-legend">
              <span className="legend-item">
                <span className="legend-dot is-strong" />
                <span>{metrics.revised} Strong</span>
              </span>
              <span className="legend-item">
                <span className="legend-dot is-attention" />
                <span>{metrics.attention} Weak/Due</span>
              </span>
              <span className="legend-item">
                <span className="legend-dot is-unrevised" />
                <span>{metrics.unrevised} Unrevised</span>
              </span>
            </div>
          </div>

          {/* Knowledge vs. Presentation Pillar Strip */}
          <div className="pillar-strip" aria-label="Knowledge versus Presentation average scores">
            <div className="pillar-card">
              <div className="pillar-head">
                <span className="pillar-name">Knowledge Pillar</span>
                <span className="pillar-val">
                  {pillars.knowledgeAvg !== null ? `${pillars.knowledgeAvg}%` : '—'}
                </span>
              </div>
              <div className="pillar-track">
                <div
                  className="pillar-bar"
                  style={{
                    width: `${pillars.knowledgeAvg ?? 0}%`,
                    background: 'var(--accent)',
                  }}
                />
              </div>
            </div>

            <div className="pillar-card">
              <div className="pillar-head">
                <span className="pillar-name">Presentation Pillar</span>
                <span className="pillar-val">
                  {pillars.presentationAvg !== null ? `${pillars.presentationAvg}%` : '—'}
                </span>
              </div>
              <div className="pillar-track">
                <div
                  className="pillar-bar"
                  style={{
                    width: `${pillars.presentationAvg ?? 0}%`,
                    background:
                      pillars.presentationAvg !== null &&
                      pillars.knowledgeAvg !== null &&
                      pillars.presentationAvg < pillars.knowledgeAvg - 4
                        ? 'var(--warn-bar)'
                        : 'var(--accent)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Tappable Subject Readiness Strip (All 6 Subjects) */}
        <section className="subjects-section" aria-label="Readiness score for each subject">
          <div className="section-head">
            <span className="section-title">Subject Readiness</span>
            <span className="section-sub">
              {subjectTheme === 'all' ? 'Tap to focus' : 'Tap again for All'}
            </span>
          </div>

          <div className="subject-list">
            {ORDERED_SUBJECT_THEMES.map((key) => {
              const m = computeSubjectMetrics(key);
              const isActive = subjectTheme === key;
              const attentionNote =
                m.attention > 0 ? `${m.attention} weak/due` : 'No weak targets';
              return (
                <button
                  key={key}
                  type="button"
                  className={`subject-row ${isActive ? 'is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onSubjectThemeChange(isActive ? 'all' : key)}
                >
                  <span className={`row-icon is-${key}`} aria-hidden="true">
                    <SubjectIcon themeKey={key} size={17} />
                  </span>
                  <span className="row-main">
                    <span className="row-top-line">
                      <span className="row-name">{SUBJECT_THEME_MAP[key].label}</span>
                      <span className="row-meta">
                        {m.revised}/{m.total} revised · {attentionNote}
                      </span>
                    </span>
                    <span className="row-bar-track" aria-hidden="true">
                      <span
                        className={`row-bar-fill is-${key}`}
                        style={{ width: `${m.readiness}%` }}
                      />
                    </span>
                  </span>
                  <span className="row-score-col">
                    <span className="row-score">{m.readiness}%</span>
                    <span className={`row-tier-tag ${m.tier.cls}`}>{m.tier.short}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Solid floor behind Vault bar & bottom nav + scroll-dissolving bottom 35% atmospheric fade */}
      <div className="dashboard-bottom-floor" aria-hidden="true" />
      <div
        className="dashboard-bottom-fade"
        aria-hidden="true"
        style={{ opacity: drawerOpen ? 0 : bottomFadeOpacity }}
      />

      {/* Scrim + Hidden Draggable Bottom Peek Drawer ("Attention & Mistake Vault") */}
      <div
        className={`drawer-scrim ${drawerOpen ? 'is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setDrawerOpen(false)}
      />

      <div className="peek-drawer-clip">
        <aside
          ref={drawerRef}
          className={`peek-drawer ${drawerOpen ? 'is-open' : ''} ${isDragging ? 'is-dragging' : ''}`}
          aria-label="Attention and Mistake Vault"
          aria-expanded={drawerOpen}
          style={
            dragTranslateY !== null
              ? { transform: `translateY(${dragTranslateY}px)` }
              : undefined
          }
        >
        <div
          className="drawer-handle-area"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <div className="grabber-pill" aria-hidden="true" />
          <div className="peek-summary-row">
            <div className="peek-left">
              <div className={`attention-beacon ${isClear ? 'is-clear' : ''}`} aria-hidden="true">
                {isClear ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                  </svg>
                )}
              </div>
              <div className="peek-copy">
                <span className="peek-title">
                  {isClear
                    ? `All clear in ${meta.label}`
                    : `${metrics.attention} ${metrics.attention === 1 ? 'topic needs' : 'topics need'} revision`}
                </span>
                <span className="peek-sub">
                  {isClear
                    ? 'No weak targets or open mistakes'
                    : `${metrics.weak} weak · ${metrics.due} re-check · ${scopedOpenMistakes.length} vault mistakes`}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="peek-toggle-pill"
              aria-expanded={drawerOpen}
              onClick={(e) => {
                e.stopPropagation();
                if (menuOpen) setMenuOpen(false);
                if (settingsOpen) setSettingsOpen(false);
                setDrawerOpen((o) => !o);
              }}
            >
              <span>{drawerOpen ? 'Hide' : 'Vault'}</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m18 15-6-6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Drawer Filter Pills: Weak / Due, Concepts, Keywords, Traps */}
        <div className="drawer-filters" role="tablist" aria-label="Filter attention and mistakes">
          <button
            type="button"
            className="filter-tab"
            role="tab"
            aria-selected={drawerTab === 'weak_due'}
            onClick={() => setDrawerTab('weak_due')}
          >
            Weak / Due <span className="filter-count">{attentionTopics.length}</span>
          </button>
          <button
            type="button"
            className="filter-tab"
            role="tab"
            aria-selected={drawerTab === 'conceptual'}
            onClick={() => setDrawerTab('conceptual')}
          >
            Concepts <span className="filter-count">{conceptualMistakes.length}</span>
          </button>
          <button
            type="button"
            className="filter-tab"
            role="tab"
            aria-selected={drawerTab === 'keyword'}
            onClick={() => setDrawerTab('keyword')}
          >
            Keywords <span className="filter-count">{keywordMistakes.length}</span>
          </button>
          <button
            type="button"
            className="filter-tab"
            role="tab"
            aria-selected={drawerTab === 'presentation'}
            onClick={() => setDrawerTab('presentation')}
          >
            Traps <span className="filter-count">{trapMistakes.length}</span>
          </button>
        </div>

        {/* Drawer Content List */}
        <div className="drawer-list" role="tabpanel">
          {drawerTab === 'weak_due' ? (
            attentionTopics.length === 0 ? (
              <div style={{ margin: 'auto 0', padding: '26px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 52, height: 52, borderRadius: 18, background: 'var(--ready-bg)', color: 'var(--ready-ink)', display: 'grid', placeItems: 'center' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
                <div className="font-display" style={{ fontSize: 18, fontWeight: 600 }}>All clear!</div>
                <p style={{ fontSize: 12, color: 'var(--ink-muted)', maxWidth: 250, lineHeight: 1.45 }}>
                  No weak or 7-day due topics in {meta.label}. ({totalAttentionAndVault === 0 ? 'Everything looks sharp.' : 'Check your open mistake tabs.'})
                </p>
              </div>
            ) : (
              attentionTopics.map(({ topic, status, progress }) => {
                const isWeak = status === 'weak';
                return (
                  <article key={topic.id} className="topic-item">
                    <div className="topic-info">
                      <div className="topic-name">{topic.title}</div>
                      <div className="topic-tags">
                        {subjectTheme === 'all' && (
                          <span className={`tag-chip is-subj-${topic.themeKey}`}>
                            {SUBJECT_THEME_MAP[topic.themeKey].short}
                          </span>
                        )}
                        <span className="tag-chip is-branch">{topic.branch}</span>
                        <span className={`tag-chip ${isWeak ? 'is-weak' : 'is-due'}`}>
                          {isWeak
                            ? `Weak · ${progress?.lastScore ?? 0}%`
                            : '7+ Day Re-Check'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {!isWeak && (
                        <button
                          type="button"
                          className="mark-revised-btn"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                          onClick={() => handleCopyReCheckPrompt(topic)}
                          title="Copy 2-question Re-Check prompt directly"
                        >
                          Copy 2-Q
                        </button>
                      )}
                      <button
                        type="button"
                        className="mark-revised-btn"
                        onClick={() => {
                          setDrawerOpen(false);
                          onLaunchTopic(topic, {
                            isReCheck: !isWeak,
                            autoStartWizard: true,
                          });
                        }}
                      >
                        {isWeak ? 'Roll / Test' : 'Re-Check'}
                      </button>
                    </div>
                  </article>
                );
              })
            )
          ) : activeMistakeList.length === 0 ? (
            <div style={{ margin: 'auto 0', padding: '26px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 52, height: 52, borderRadius: 18, background: 'var(--ready-bg)', color: 'var(--ready-ink)', display: 'grid', placeItems: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <div className="font-display" style={{ fontSize: 18, fontWeight: 600 }}>Zero open entries</div>
              <p style={{ fontSize: 12, color: 'var(--ink-muted)', maxWidth: 250, lineHeight: 1.45 }}>
                All logged items in this Mistake Vault category have been cleared.
              </p>
            </div>
          ) : (
            activeMistakeList.map((entry) => {
              const subjTheme = subjectKeyToThemeKey(entry.subject);
              return (
                <article
                  key={entry.id}
                  className={`topic-item ${clearingIds.has(entry.id) ? 'is-clearing' : ''}`}
                >
                  <div className="topic-info">
                    <div className="topic-name" style={{ fontWeight: 600 }}>
                      {entry.text}
                    </div>
                    <div className="topic-tags">
                      {subjectTheme === 'all' && (
                        <span className={`tag-chip is-subj-${subjTheme}`}>
                          {SUBJECT_THEME_MAP[subjTheme].short}
                        </span>
                      )}
                      <span className="tag-chip is-branch" style={{ whiteSpace: 'normal' }}>
                        {entry.itemLabel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mark-revised-btn"
                    onClick={() => handleMarkMistakeFixed(entry)}
                    aria-label="Mark mistake as fixed"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Fixed
                  </button>
                </article>
              );
            })
          )}
        </div>
        </aside>
      </div>

      {/* Floating Undo Toast */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {toast.message}
          </span>
          {toast.undoMistakeId && (
            <button
              type="button"
              className="toast-undo"
              onClick={() => {
                setMistakeFixed(toast.undoMistakeId!, false);
                if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );
}

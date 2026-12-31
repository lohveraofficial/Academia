import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPromptForTopic,
  getFilteredTopics,
  hasCustomSubFilter,
} from '../data/rollablePool';
import { useAcademiaStore } from '../store/useAcademiaStore';
import {
  DROPDOWN_SUBJECT_ORDER,
  SUBJECT_THEME_MAP,
  SubjectIcon,
  SubjectWatermark,
} from '../theme/subjects';
import type {
  AcademiaResultV1,
  RollableTopic,
  SubjectSubFilters,
  ThemeSubjectKey,
} from '../types/academia';
import { audioEngine } from '../utils/audioSynth';
import { buildSampleResultJson, parseAcademiaResultJson } from '../utils/jsonParser';
import { ManualPickerSheet } from './ManualPickerSheet';

export interface FocusIncomingTarget {
  topic: RollableTopic;
  isReCheck?: boolean;
  autoStartWizard?: boolean;
  nonce: number;
}

interface FocusViewProps {
  subjectTheme: ThemeSubjectKey;
  onSubjectThemeChange: (next: ThemeSubjectKey) => void;
  incomingTarget: FocusIncomingTarget | null;
  onClearIncomingTarget: () => void;
  quickRollTrigger: number;
  onShufflingChange: (shuffling: boolean) => void;
}

type WizardStep = 0 | 1 | 2 | 3 | 4; // 0 = Roller, 1 = Prepare, 2 = Copy Prompt, 3 = Paste JSON, 4 = Done

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  color: string;
  shape: 'circle' | 'pill';
  life: number;
}

const SHUFFLE_SCHEDULE_MS = [42, 46, 52, 58, 66, 76, 90, 108, 132, 164, 210];

export function FocusView({
  subjectTheme,
  onSubjectThemeChange,
  incomingTarget,
  onClearIncomingTarget,
  quickRollTrigger,
  onShufflingChange,
}: FocusViewProps) {
  const {
    state,
    getProgress,
    getDisplayStatus,
    ingestResult,
    toggleSound,
    updateSubFilters,
    adjustLitWrittenCount,
  } = useAcademiaStore();

  const soundOn = state.preferences.soundOn;
  const subFilters = state.preferences.subFilters;

  // Roller state — Curiosity-first: currentTopic starts null (mystery card)
  const [currentTopic, setCurrentTopic] = useState<RollableTopic | null>(null);
  const [previewTopic, setPreviewTopic] = useState<RollableTopic | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const [tickPhase, setTickPhase] = useState<'none' | 'up' | 'down'>('none');
  const [isLanding, setIsLanding] = useState(false);
  const [dialAngle, setDialAngle] = useState(0);

  // Popovers & Sheets
  const [menuOpen, setMenuOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Progressive M100 Drill Wizard State
  const [wizardStep, setWizardStep] = useState<WizardStep>(0);
  const [isReCheckDrill, setIsReCheckDrill] = useState(false);
  const [mathsPreFlightDone, setMathsPreFlightDone] = useState(false);
  const [writingPromptIdx, setWritingPromptIdx] = useState(0);
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonWarnings, setJsonWarnings] = useState<string[]>([]);
  const [lastSavedResult, setLastSavedResult] = useState<{
    result: AcademiaResultV1;
    newMistakesCount: number;
  } | null>(null);

  const recentIdsRef = useRef<string[]>([]);
  const shuffleTimerRef = useRef<number | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const deckWrapRef = useRef<HTMLDivElement | null>(null);
  const rafParticlesRef = useRef<number | null>(null);

  const filteredPool = useMemo(
    () => getFilteredTopics(subjectTheme, subFilters),
    [subjectTheme, subFilters]
  );

  const studiedCountInPool = useMemo(
    () => filteredPool.filter((t) => getDisplayStatus(t.id) === 'mastered').length,
    [filteredPool, getDisplayStatus]
  );

  const subjectMeta = SUBJECT_THEME_MAP[subjectTheme];
  const customFilterActive = hasCustomSubFilter(subjectTheme, subFilters);

  // Sync parent shuffling visual state
  useEffect(() => {
    onShufflingChange(isShuffling);
  }, [isShuffling, onShufflingChange]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
      if (rafParticlesRef.current) cancelAnimationFrame(rafParticlesRef.current);
    };
  }, []);

  // Optional 25-min study timer in Step 1
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          audioEngine.playRevealChord(soundOn);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, soundOn]);

  // Handle incoming target routed from Dashboard / Mistake Vault
  useEffect(() => {
    if (!incomingTarget) return;
    const { topic, isReCheck, autoStartWizard } = incomingTarget;
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    setIsShuffling(false);
    setPreviewTopic(null);
    setCurrentTopic(topic);
    setIsReCheckDrill(Boolean(isReCheck));
    setMathsPreFlightDone(false);
    setWritingPromptIdx(0);
    setJsonInput('');
    setJsonError(null);
    setJsonWarnings([]);
    setLastSavedResult(null);
    setCopiedPrompt(false);
    setShowPromptPreview(false);
    setWizardStep(autoStartWizard ? 1 : 0);
    setIsLanding(true);
    onClearIncomingTarget();
  }, [incomingTarget, onClearIncomingTarget]);

  // Canvas particle burst on reveal (exact physics from index.html)
  const burstParticles = useCallback((themeKey: ThemeSubjectKey) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const palette = (SUBJECT_THEME_MAP[themeKey] || SUBJECT_THEME_MAP.science).accentPalette;

    const particles: Particle[] = [];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 2.4 + Math.random() * 4.2;
      particles.push({
        x: cx + Math.cos(angle) * 28,
        y: cy + Math.sin(angle) * 22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.1,
        size: 3 + Math.random() * 3.8,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.24,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? 'circle' : 'pill',
        life: 1,
      });
    }

    if (rafParticlesRef.current) cancelAnimationFrame(rafParticlesRef.current);
    const animate = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);
      let alive = false;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.08;
        p.rotation += p.vr;
        p.life -= 0.024;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const w = p.size * 1.65;
          const h = p.size * 0.7;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
          } else {
            ctx.rect(-w / 2, -h / 2, w, h);
          }
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive) {
        rafParticlesRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    };
    rafParticlesRef.current = requestAnimationFrame(animate);
  }, []);

  // Spawn physical deck-flick card off top of deck
  const spawnDeckFlick = useCallback((dir: 1 | -1) => {
    const wrap = deckWrapRef.current;
    if (!wrap) return;
    const flick = document.createElement('div');
    flick.className = 'deck-flick';
    flick.style.setProperty('--flick-x', `${dir * 22}px`);
    flick.style.setProperty('--flick-rot', `${dir * 7}deg`);
    wrap.appendChild(flick);
    window.setTimeout(() => flick.remove(), 340);
  }, []);

  // Smart weighted selection: prioritize unmastered (recheck / weak / untouched) and avoid recent repeats
  const pickNextTopic = useCallback((): RollableTopic => {
    const pool = filteredPool;
    const unmastered = pool.filter((t) => getDisplayStatus(t.id) !== 'mastered');
    const source = unmastered.length > 0 ? unmastered : pool;
    const withoutCurrent = currentTopic
      ? source.filter((t) => t.id !== currentTopic.id)
      : source;
    const candidates = withoutCurrent.length > 0 ? withoutCurrent : source;
    const nonRecent = candidates.filter((t) => !recentIdsRef.current.slice(-4).includes(t.id));
    const finalPool = nonRecent.length > 0 ? nonRecent : candidates;
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
    recentIdsRef.current.push(chosen.id);
    if (recentIdsRef.current.length > 12) recentIdsRef.current.shift();
    return chosen;
  }, [filteredPool, getDisplayStatus, currentTopic]);

  // Kinetic decelerating shuffle animation (exact timing & feel from index.html)
  const runRollAnimation = useCallback(() => {
    if (isShuffling || filteredPool.length === 0) return;
    setMenuOpen(false);
    setFilterOpen(false);
    setWizardStep(0);
    setIsReCheckDrill(false);
    setLastSavedResult(null);
    setJsonInput('');
    setJsonError(null);
    setJsonWarnings([]);

    const target = pickNextTopic();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setCurrentTopic(target);
      setPreviewTopic(null);
      setIsLanding(true);
      audioEngine.playRevealChord(soundOn);
      return;
    }

    setIsShuffling(true);
    setIsLanding(false);

    let step = 0;
    let lastPreviewId = currentTopic?.id ?? '';

    const nextTick = () => {
      if (step < SHUFFLE_SCHEDULE_MS.length) {
        let preview = filteredPool[Math.floor(Math.random() * filteredPool.length)];
        if (filteredPool.length > 1 && preview.id === lastPreviewId) {
          preview = filteredPool[(filteredPool.indexOf(preview) + 1) % filteredPool.length];
        }
        lastPreviewId = preview.id;
        setPreviewTopic(preview);
        audioEngine.playTick(step, SHUFFLE_SCHEDULE_MS.length, soundOn);

        const deltaAngle = Math.max(12, 44 - step * 2.6);
        setDialAngle((prev) => prev + deltaAngle);
        setTickPhase(step % 2 === 0 ? 'up' : 'down');

        if (step % 2 === 0 && step < SHUFFLE_SCHEDULE_MS.length - 1) {
          spawnDeckFlick(step % 4 === 0 ? 1 : -1);
        }

        const delay = SHUFFLE_SCHEDULE_MS[step];
        step += 1;
        shuffleTimerRef.current = window.setTimeout(nextTick, delay);
      } else {
        setPreviewTopic(null);
        setCurrentTopic(target);
        setTickPhase('none');
        setIsShuffling(false);
        setDialAngle((prev) => prev + 20);
        setIsLanding(false);
        requestAnimationFrame(() => {
          setIsLanding(true);
        });
        audioEngine.playRevealChord(soundOn);
        burstParticles(target.themeKey);
      }
    };

    nextTick();
  }, [isShuffling, filteredPool, pickNextTopic, soundOn, currentTopic, spawnDeckFlick, burstParticles]);

  // Support PWA Quick-Roll shortcut (`/?quickroll=1`)
  const handledQuickRollRef = useRef(0);
  useEffect(() => {
    if (quickRollTrigger > handledQuickRollRef.current) {
      handledQuickRollRef.current = quickRollTrigger;
      const timer = window.setTimeout(() => runRollAnimation(), 180);
      return () => window.clearTimeout(timer);
    }
  }, [quickRollTrigger, runRollAnimation]);

  // Keyboard shortcuts (`R` to roll when on Roller screen, `Escape` to close popovers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        if (filterOpen) setFilterOpen(false);
        if (pickerOpen) setPickerOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (
        wizardStep === 0 &&
        !menuOpen &&
        !filterOpen &&
        !pickerOpen &&
        e.key.toLowerCase() === 'r' &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        runRollAnimation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, filterOpen, pickerOpen, wizardStep, runRollAnimation]);

  // Switching subject returns to Curiosity-First mystery card (no pre-reveal!)
  const handleSelectSubject = (next: ThemeSubjectKey) => {
    setMenuOpen(false);
    setFilterOpen(false);
    if (next !== subjectTheme) {
      onSubjectThemeChange(next);
      setCurrentTopic(null);
      setPreviewTopic(null);
      setWizardStep(0);
      setIsReCheckDrill(false);
      setIsLanding(false);
      audioEngine.playTick(6, 10, soundOn);
    }
  };

  // Ripple helper
  const spawnRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 0.6;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    const x = (e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
    const y = (e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    button.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 540);
  };

  // Start M100 Drill Wizard for landed topic
  const startDrillWizard = () => {
    if (!currentTopic) return;
    const status = getDisplayStatus(currentTopic.id);
    setIsReCheckDrill(status === 'recheck');
    setMathsPreFlightDone(false);
    setWritingPromptIdx(
      currentTopic.writingItem
        ? Math.floor(Math.random() * currentTopic.writingItem.samplePrompts.length)
        : 0
    );
    setTimerOpen(false);
    setTimerRunning(false);
    setTimerSeconds(25 * 60);
    setCopiedPrompt(false);
    setShowPromptPreview(false);
    setJsonInput('');
    setJsonError(null);
    setJsonWarnings([]);
    setLastSavedResult(null);
    setWizardStep(1);
    audioEngine.playTick(7, 10, soundOn);
  };

  const activeTopic = isShuffling ? previewTopic : currentTopic;
  const activeProgress = activeTopic ? getProgress(activeTopic.id) : undefined;
  const activeStatus = activeTopic ? getDisplayStatus(activeTopic.id) : 'untouched';

  const generatedPrompt = useMemo(() => {
    if (!currentTopic) return '';
    return buildPromptForTopic(currentTopic, {
      isReCheck: isReCheckDrill,
      writtenCount: getProgress(currentTopic.id)?.writtenAnswersCount ?? 0,
      writingPromptIndex: writingPromptIdx,
    });
  }, [currentTopic, isReCheckDrill, getProgress, writingPromptIdx]);

  const handleCopyPrompt = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      audioEngine.playTick(9, 10, soundOn);
      window.setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = generatedPrompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2400);
    }
  };

  const handlePasteSample = (variant: 'mastered' | 'weak' = 'mastered') => {
    if (!currentTopic) return;
    const mode = isReCheckDrill ? 'recheck' : currentTopic.defaultMode;
    setJsonInput(buildSampleResultJson(currentTopic.id, currentTopic.subject, mode, variant));
    setJsonError(null);
    setJsonWarnings([]);
  };

  const handleValidateAndSave = () => {
    if (!currentTopic) return;
    const parsed = parseAcademiaResultJson(jsonInput, currentTopic.id);
    if (!parsed.ok) {
      setJsonError(parsed.error);
      setJsonWarnings([]);
      return;
    }
    setJsonError(null);
    setJsonWarnings(parsed.warnings);
    const outcome = ingestResult(parsed.data);
    setLastSavedResult({
      result: parsed.data,
      newMistakesCount: outcome.newMistakesCount,
    });
    setWizardStep(4);
    if (!outcome.streakIgnition) {
      // If today's fire was already lit earlier, still reward with soft chime + burst
      audioEngine.playRevealChord(soundOn);
      burstParticles(currentTopic.themeKey);
    }
  };

  // Sub-filter toggle helpers
  const toggleBranchFilter = <K extends 'science' | 'sst' | 'english' | 'hindi'>(
    group: K,
    key: keyof SubjectSubFilters[K]
  ) => {
    updateSubFilters((prev) => {
      const nextGroup = { ...prev[group], [key]: !prev[group][key] };
      // Prevent unchecking all boxes in a group
      if (!Object.values(nextGroup).some(Boolean)) return prev;
      return { ...prev, [group]: nextGroup };
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <>
      {/* Top Controls: Subject Dropdown + Sub-filter (⋮) + Manual List + Sound */}
      <section className="top-controls" aria-label="Subject selection and controls">
        <div className="dropdown-wrap">
          <button
            type="button"
            className="dropdown-trigger"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            disabled={isShuffling}
            onClick={() => {
              setFilterOpen(false);
              setMenuOpen((o) => !o);
            }}
          >
            <span className="trigger-left">
              <span className="subject-badge-icon" aria-hidden="true">
                <SubjectIcon themeKey={subjectTheme} size={16} />
              </span>
              <span className="trigger-text">
                <span className="trigger-name">{subjectMeta.label}</span>
                <span className="trigger-count">
                  {filteredPool.length} {subjectTheme === 'math' ? 'chapters' : 'targets'}
                  {customFilterActive ? ' · filtered' : ''}
                </span>
              </span>
            </span>
            <svg
              className="chevron-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          <div
            className={`dropdown-menu ${menuOpen ? 'is-open' : ''}`}
            role="listbox"
            aria-label="Choose a subject"
          >
            {DROPDOWN_SUBJECT_ORDER.map((key) => {
              const m = SUBJECT_THEME_MAP[key];
              const count = getFilteredTopics(key, subFilters).length;
              const selected = key === subjectTheme;
              return (
                <button
                  key={key}
                  type="button"
                  className="dropdown-option"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleSelectSubject(key)}
                >
                  <span className="option-left">
                    <span className={`option-icon is-${key}`} aria-hidden="true">
                      <SubjectIcon themeKey={key} size={16} />
                    </span>
                    <span className="option-meta">
                      <span className="option-title">{m.label}</span>
                      <span className="option-sub">
                        {key === 'all' ? `Mix across all ${count} targets` : m.subtitle}
                      </span>
                    </span>
                  </span>
                  <svg
                    className="option-check"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>

        {/* Three-Dots Sub-Filter (⋮) when subject has sub-branches */}
        {subjectMeta.hasSubFilters && (
          <button
            type="button"
            className={`icon-btn ${filterOpen ? 'is-active' : ''}`}
            aria-label={`Filter ${subjectMeta.label} branches`}
            aria-expanded={filterOpen}
            title="Sub-branch filters"
            onClick={() => {
              setMenuOpen(false);
              setFilterOpen((o) => !o);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
            {customFilterActive && <span className="filter-active-dot" aria-hidden="true" />}
          </button>
        )}

        {/* Hidden Manual Picker Trigger (List icon) */}
        <button
          type="button"
          className="icon-btn"
          aria-label="Browse syllabus manually"
          title="Pick chapter manually"
          onClick={() => {
            setMenuOpen(false);
            setFilterOpen(false);
            setPickerOpen(true);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
        </button>

        {/* Sound Toggle */}
        <button
          type="button"
          className="icon-btn"
          aria-pressed={soundOn}
          aria-label="Toggle shuffle and chime sound"
          title={soundOn ? 'Sound on' : 'Sound muted'}
          onClick={() => {
            const next = !soundOn;
            toggleSound();
            if (next) audioEngine.playTick(8, 10, true);
          }}
        >
          {soundOn ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          )}
        </button>

        {/* Sub-filter Popover */}
        {filterOpen && subjectMeta.hasSubFilters && (
          <div className="popover-panel" role="dialog" aria-label={`${subjectMeta.label} sub-filters`}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
                {subjectMeta.label} Branches
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                {filteredPool.length} active
              </span>
            </div>

            {subjectTheme === 'science' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(['Physics', 'Chemistry', 'Biology'] as const).map((branch) => (
                  <label
                    key={branch}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: subFilters.science[branch] ? 'var(--surface-pill)' : 'var(--screen-bg)',
                      cursor: 'pointer',
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    <span>{branch}</span>
                    <input
                      type="checkbox"
                      checked={subFilters.science[branch]}
                      onChange={() => toggleBranchFilter('science', branch)}
                      style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                    />
                  </label>
                ))}
              </div>
            )}

            {subjectTheme === 'sst' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(['History', 'Geography', 'Civics', 'Economics'] as const).map((branch) => (
                  <label
                    key={branch}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: subFilters.sst[branch] ? 'var(--surface-pill)' : 'var(--screen-bg)',
                      cursor: 'pointer',
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    <span>{branch}</span>
                    <input
                      type="checkbox"
                      checked={subFilters.sst[branch]}
                      onChange={() => toggleBranchFilter('sst', branch)}
                      style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                    />
                  </label>
                ))}
              </div>
            )}

            {(subjectTheme === 'english' || subjectTheme === 'hindi') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(['Literature', 'Writing', 'Grammar'] as const).map((branch) => {
                  const checked = subFilters[subjectTheme][branch];
                  return (
                    <label
                      key={branch}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 12,
                        background: checked ? 'var(--surface-pill)' : 'var(--screen-bg)',
                        cursor: 'pointer',
                        fontSize: 13.5,
                        fontWeight: 600,
                      }}
                    >
                      <span>{branch}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBranchFilter(subjectTheme, branch)}
                        style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {subjectTheme === 'it' && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '9px 10px',
                  borderRadius: 12,
                  background: subFilters.it.includeEmployability ? 'var(--surface-pill)' : 'var(--screen-bg)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-primary)' }}>
                    Include Employability Skills
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    Off by default so core 40-mark Part B units roll first
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={subFilters.it.includeEmployability}
                  onChange={() =>
                    updateSubFilters((prev) => ({
                      ...prev,
                      it: { includeEmployability: !prev.it.includeEmployability },
                    }))
                  }
                  style={{ accentColor: 'var(--accent)', width: 17, height: 17, flexShrink: 0 }}
                />
              </label>
            )}
          </div>
        )}
      </section>

      {(menuOpen || filterOpen) && (
        <div
          className="menu-scrim"
          aria-hidden="true"
          onClick={() => {
            setMenuOpen(false);
            setFilterOpen(false);
          }}
        />
      )}

      {/* Centerpiece Stage */}
      <section className="stage" aria-live="polite">
        <canvas ref={confettiCanvasRef} id="confetti-canvas" aria-hidden="true" />

        {/* Orbital Kinetic Dial */}
        <div className="orbit-ring" aria-hidden="true">
          <svg viewBox="0 0 312 312" fill="none">
            <g className="orbit-dial" style={{ transform: `rotate(${dialAngle}deg)` }}>
              <circle cx="156" cy="156" r="146" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="3 9" />
              <circle cx="156" cy="156" r="134" stroke="currentColor" strokeOpacity="0.09" strokeWidth="1" />
              <circle cx="156" cy="10" r="3.5" fill="currentColor" fillOpacity="0.55" />
              <circle cx="302" cy="156" r="2.5" fill="currentColor" fillOpacity="0.35" />
              <circle cx="156" cy="302" r="2.5" fill="currentColor" fillOpacity="0.35" />
              <circle cx="10" cy="156" r="2.5" fill="currentColor" fillOpacity="0.35" />
            </g>
          </svg>
        </div>

        {/* Layered Deck + Active Card / Progressive Wizard */}
        <div
          ref={deckWrapRef}
          className={`deck-wrap ${wizardStep > 0 ? 'is-wizard' : ''}`}
        >
          <div className="deck-ghost ghost-2" aria-hidden="true" />
          <div className="deck-ghost ghost-1" aria-hidden="true" />

          {/* MODE A: ROLLER CARD (Step 0) */}
          {wizardStep === 0 && (
            <article
              className={`topic-card is-clickable ${isShuffling ? 'is-cycling' : ''} ${
                tickPhase === 'up' ? 'tick-up' : tickPhase === 'down' ? 'tick-down' : ''
              } ${isLanding ? 'is-landing' : ''}`}
              onClick={() => {
                if (!isShuffling) runRollAnimation();
              }}
              title={activeTopic ? 'Tap to roll another target' : 'Tap to draw your next target'}
            >
              <div className="card-sheen" aria-hidden="true" />
              <div className="card-watermark" aria-hidden="true">
                <SubjectWatermark themeKey={activeTopic ? activeTopic.themeKey : subjectTheme} />
              </div>

              {!activeTopic ? (
                /* CURIOSITY-FIRST MYSTERY IDLE CARD */
                <>
                  <div className="card-top">
                    <span className="card-subject-pill">
                      <SubjectIcon themeKey={subjectTheme} size={14} />
                      <span>{subjectMeta.label}</span>
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--ink-muted)',
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: 'var(--screen-bg)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      M100 Engine
                    </span>
                  </div>

                  <div className="card-body" style={{ textAlign: 'center', padding: '22px 6px' }}>
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 20,
                        background: 'var(--surface-pill)',
                        color: 'var(--accent)',
                        display: 'grid',
                        placeItems: 'center',
                        margin: '0 auto 16px',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)',
                      }}
                    >
                      <SubjectIcon themeKey={subjectTheme} size={26} />
                    </div>
                    <h1 className="topic-title" style={{ fontSize: 25 }}>
                      Ready for your next target?
                    </h1>
                    <p className="topic-summary" style={{ marginTop: 10 }}>
                      Tap to draw your next target from {filteredPool.length}{' '}
                      {subjectTheme === 'math' ? 'board chapters' : 'CBSE board items'}.
                    </p>
                  </div>

                  <div className="card-footer">
                    <span className="footer-tag">
                      <span className="footer-dot" aria-hidden="true" />
                      <span>{studiedCountInPool}/{filteredPool.length} mastered</span>
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      Paper-first · 80%+ gate
                    </span>
                  </div>
                </>
              ) : (
                /* LANDED / SHUFFLING TARGET CARD */
                <>
                  <div className="card-top">
                    <span className="card-subject-pill">
                      <SubjectIcon themeKey={activeTopic.themeKey} size={14} />
                      <span>{SUBJECT_THEME_MAP[activeTopic.themeKey].short}</span>
                    </span>

                    <span
                      className="tag-chip"
                      style={{
                        background:
                          activeStatus === 'mastered'
                            ? 'var(--ready-bg)'
                            : activeStatus === 'weak'
                              ? 'var(--weak-bg)'
                              : activeStatus === 'recheck'
                                ? 'var(--due-bg)'
                                : 'var(--surface-tint)',
                        color:
                          activeStatus === 'mastered'
                            ? 'var(--ready-ink)'
                            : activeStatus === 'weak'
                              ? 'var(--weak-ink)'
                              : activeStatus === 'recheck'
                                ? 'var(--due-ink)'
                                : 'var(--ink-secondary)',
                      }}
                    >
                      {activeStatus === 'mastered'
                        ? `Mastered · ${activeProgress?.bestScore ?? 90}%`
                        : activeStatus === 'weak'
                          ? `Weak · ${activeProgress?.lastScore ?? 0}%`
                          : activeStatus === 'recheck'
                            ? '7-Day Re-Check'
                            : 'Fresh Target'}
                    </span>
                  </div>

                  <div className="card-body">
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        color: 'var(--ink-muted)',
                        marginBottom: 6,
                      }}
                    >
                      {activeTopic.chapter}
                    </div>
                    <h1 className="topic-title">{activeTopic.title}</h1>
                    <p className="topic-summary">{activeTopic.summary}</p>
                  </div>

                  <div className="card-footer">
                    <span className="footer-tag">
                      <span className="footer-dot" aria-hidden="true" />
                      <span>{activeTopic.branch}</span>
                    </span>
                    <span className="footer-time" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <span>{activeTopic.duration}</span>
                    </span>
                  </div>
                </>
              )}
            </article>
          )}

          {/* MODE B: PROGRESSIVE STEP-BY-STEP M100 WIZARD (Steps 1-4) */}
          {wizardStep > 0 && currentTopic && (
            <article className="topic-card" style={{ minHeight: 390, cursor: 'default' }}>
              <div className="card-watermark" aria-hidden="true">
                <SubjectWatermark themeKey={currentTopic.themeKey} />
              </div>

              {/* Wizard Card Top Header: Subtle Back + Step Pill */}
              <div className="card-top" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 1 || wizardStep === 4) {
                      setWizardStep(0);
                    } else {
                      setWizardStep((s) => Math.max(1, s - 1) as WizardStep);
                    }
                  }}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--screen-bg)',
                    color: 'var(--ink-secondary)',
                    borderRadius: 11,
                    padding: '5px 10px',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  ← {wizardStep === 1 ? 'Card' : wizardStep === 4 ? 'Done' : 'Back'}
                </button>

                <span className="card-subject-pill" style={{ fontSize: 11.5 }}>
                  {wizardStep === 4
                    ? 'Drill Logged'
                    : isReCheckDrill
                      ? `Re-Check · Step ${wizardStep} of 3`
                      : `Step ${wizardStep} of 3`}
                </span>
              </div>

              {/* STEP 1: PREPARE / PAPER WARM-UP */}
              {wizardStep === 1 && (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {isReCheckDrill ? '7-Day Retention Re-Check' : `${currentTopic.subject} · ${currentTopic.branch}`}
                    </div>
                    <h2 className="font-display" style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.18, marginTop: 4, color: 'var(--ink-primary)' }}>
                      {currentTopic.title}
                    </h2>

                    {/* Subject-specific Step 1 preparation UI */}
                    {isReCheckDrill ? (
                      <div style={{ marginTop: 12, padding: '11px 12px', borderRadius: 15, background: 'var(--due-bg)', color: 'var(--due-ink)', fontSize: 12.5, fontWeight: 600, lineHeight: 1.45 }}>
                        2 sharp board-level recall questions. Score 80%+ to refresh mastery, or demote back to Weak for tomorrow.
                      </div>
                    ) : currentTopic.mathsChapter ? (
                      /* MATHS MANDATORY 10-VARIATION PRE-FLIGHT */
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ padding: '11px 12px', borderRadius: 15, background: 'var(--surface-tint)', border: '1px solid var(--border-subtle)', fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                          <strong style={{ color: 'var(--ink-primary)' }}>Paper Pre-Flight:</strong> Practice at least <strong>10 sample-paper variations</strong> of this chapter on physical paper before taking the AI board stress-test.
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {currentTopic.mathsChapter.keyArchetypes.slice(0, 3).map((arch, idx) => (
                            <span key={idx} className="tag-chip is-branch" style={{ whiteSpace: 'normal', lineHeight: 1.3 }}>
                              {arch}
                            </span>
                          ))}
                        </div>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 12px',
                            borderRadius: 14,
                            border: `1.5px solid ${mathsPreFlightDone ? 'var(--accent)' : 'var(--border-subtle)'}`,
                            background: mathsPreFlightDone ? 'var(--surface-pill)' : 'var(--screen-bg)',
                            cursor: 'pointer',
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--ink-primary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={mathsPreFlightDone}
                            onChange={(e) => setMathsPreFlightDone(e.target.checked)}
                            style={{ accentColor: 'var(--accent)', width: 17, height: 17 }}
                          />
                          <span>I solved 10+ variations on paper</span>
                        </label>
                      </div>
                    ) : currentTopic.litItem ? (
                      /* LITERATURE 0/5 WRITTEN COUNTER */
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                          {currentTopic.litItem.book} · {currentTopic.litItem.author}
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 12px',
                            borderRadius: 15,
                            background: 'var(--surface-tint)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                              Written Board Answers
                            </div>
                            <div className="font-display tabular-nums" style={{ fontSize: 19, fontWeight: 700, color: 'var(--accent)' }}>
                              {getProgress(currentTopic.id)?.writtenAnswersCount ?? 0} / 5 written
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => adjustLitWrittenCount(currentTopic.id, -1)}
                              aria-label="Decrease written answer count"
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 10,
                                border: '1px solid var(--border-subtle)',
                                background: 'var(--surface-card)',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustLitWrittenCount(currentTopic.id, 1)}
                              aria-label="Increase written answer count"
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 10,
                                border: '1px solid var(--border-strong)',
                                background: 'var(--surface-pill)',
                                color: 'var(--accent)',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : currentTopic.writingItem ? (
                      /* WRITING PROMPT ROULETTE */
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span className="tag-chip is-branch">
                            {currentTopic.writingItem.marks} Marks · {currentTopic.writingItem.wordLimit}
                          </span>
                          {currentTopic.writingItem.samplePrompts.length > 1 && (
                            <button
                              type="button"
                              className="caption-link"
                              onClick={() =>
                                setWritingPromptIdx(
                                  (i) => (i + 1) % currentTopic.writingItem!.samplePrompts.length
                                )
                              }
                            >
                              Shuffle task
                            </button>
                          )}
                        </div>
                        <div style={{ padding: '11px 12px', borderRadius: 15, background: 'var(--surface-tint)', border: '1px solid var(--border-subtle)', fontSize: 13, color: 'var(--ink-primary)', lineHeight: 1.5, fontWeight: 500 }}>
                          {currentTopic.writingItem.samplePrompts[writingPromptIdx % currentTopic.writingItem.samplePrompts.length]}
                        </div>
                      </div>
                    ) : currentTopic.grammarItem ? (
                      /* GRAMMAR RULE UNIT */
                      <div style={{ marginTop: 12, padding: '11px 12px', borderRadius: 15, background: 'var(--surface-tint)', border: '1px solid var(--border-subtle)', fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--ink-primary)' }}>Rule Focus:</strong>{' '}
                        {currentTopic.grammarItem.ruleFocus}
                      </div>
                    ) : (
                      /* SCIENCE / SST / IT: NCERT FOCUS + OPTIONAL COLLAPSIBLE 25-MIN TIMER */
                      <div style={{ marginTop: 11, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                          {currentTopic.itUnit
                            ? currentTopic.itUnit.highYieldTopics.join(' · ')
                            : currentTopic.summary}
                        </p>

                        {/* Collapsible 25-min Study Timer Pill */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setTimerOpen((o) => !o)}
                            style={{
                              border: '1px solid var(--border-subtle)',
                              background: timerRunning ? 'var(--surface-pill)' : 'var(--screen-bg)',
                              color: timerRunning ? 'var(--accent)' : 'var(--ink-secondary)',
                              borderRadius: 999,
                              padding: '6px 12px',
                              fontSize: 12,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              cursor: 'pointer',
                              fontFamily: 'var(--font-ui)',
                            }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 7v5l3 2" />
                            </svg>
                            <span className="tabular-nums">
                              {timerOpen || timerRunning ? formatTimer(timerSeconds) : '25m Timer'}
                            </span>
                          </button>

                          {timerOpen && (
                            <>
                              <button
                                type="button"
                                onClick={() => setTimerRunning((r) => !r)}
                                style={{
                                  border: 'none',
                                  background: 'var(--accent)',
                                  color: 'var(--accent-ink)',
                                  borderRadius: 999,
                                  padding: '6px 12px',
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  fontFamily: 'var(--font-ui)',
                                }}
                              >
                                {timerRunning ? 'Pause' : 'Start'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTimerRunning(false);
                                  setTimerSeconds(25 * 60);
                                }}
                                className="caption-link"
                              >
                                Reset
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cta-btn"
                    disabled={Boolean(currentTopic.mathsChapter && !isReCheckDrill && !mathsPreFlightDone)}
                    onClick={(e) => {
                      spawnRipple(e);
                      setTimerRunning(false);
                      setWizardStep(2);
                      audioEngine.playTick(8, 10, soundOn);
                    }}
                  >
                    {currentTopic.mathsChapter && !isReCheckDrill
                      ? 'Done (10 Variations Solved) →'
                      : currentTopic.litItem || currentTopic.writingItem || currentTopic.grammarItem
                        ? 'Next →'
                        : "I'm Ready — Next →"}
                  </button>
                </div>
              )}

              {/* STEP 2: COPY CBSE EXAMINER PROMPT */}
              {wizardStep === 2 && (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: 14 }}>
                  <div>
                    <h2 className="font-display" style={{ fontSize: 23, fontWeight: 600, lineHeight: 1.18, color: 'var(--ink-primary)' }}>
                      Run the CBSE Board Examiner
                    </h2>
                    <p style={{ marginTop: 8, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                      Solve on paper &amp; complete the 80–100% loop in Gemini/ChatGPT.
                    </p>

                    <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
                      <button
                        type="button"
                        className="cta-btn"
                        onClick={(e) => {
                          spawnRipple(e);
                          handleCopyPrompt();
                        }}
                      >
                        {copiedPrompt ? (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="9" y="9" width="13" height="13" rx="2" />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                            <span>Copy AI Examiner Prompt</span>
                          </>
                        )}
                      </button>

                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="caption-link"
                          onClick={() => setShowPromptPreview((p) => !p)}
                        >
                          {showPromptPreview ? 'Hide prompt preview' : 'Preview examiner prompt'}
                        </button>
                      </div>

                      {showPromptPreview && (
                        <pre
                          className="font-mono"
                          style={{
                            maxHeight: 136,
                            overflowY: 'auto',
                            padding: 10,
                            borderRadius: 13,
                            background: 'var(--screen-bg)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: 10.5,
                            lineHeight: 1.45,
                            color: 'var(--ink-secondary)',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            userSelect: 'text',
                          }}
                        >
                          {generatedPrompt}
                        </pre>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="cta-ghost-btn"
                    style={{ width: '100%', height: 50 }}
                    onClick={() => {
                      setWizardStep(3);
                      audioEngine.playTick(8, 10, soundOn);
                    }}
                  >
                    I Have the Result JSON →
                  </button>
                </div>
              )}

              {/* STEP 3: LOCK IN RESULT JSON */}
              {wizardStep === 3 && (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                      <h2 className="font-display" style={{ fontSize: 21, fontWeight: 600, color: 'var(--ink-primary)' }}>
                        Lock In Result JSON
                      </h2>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          type="button"
                          className="caption-link"
                          onClick={() => handlePasteSample('mastered')}
                        >
                          Paste Sample JSON
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={jsonInput}
                      onChange={(e) => {
                        setJsonInput(e.target.value);
                        if (jsonError) setJsonError(null);
                      }}
                      placeholder={'Paste the ```json { "schema": "academia.result.v1", ... } ``` block from Gemini or ChatGPT...'}
                      rows={7}
                      className="font-mono"
                      style={{
                        width: '100%',
                        padding: 12,
                        borderRadius: 16,
                        border: `1.5px solid ${jsonError ? 'var(--weak-ink)' : 'var(--border-subtle)'}`,
                        background: 'var(--screen-bg)',
                        color: 'var(--ink-primary)',
                        fontSize: 11.5,
                        lineHeight: 1.48,
                        resize: 'vertical',
                        userSelect: 'text',
                      }}
                    />

                    {jsonError && (
                      <div
                        role="alert"
                        style={{
                          padding: '8px 11px',
                          borderRadius: 12,
                          background: 'var(--weak-bg)',
                          color: 'var(--weak-ink)',
                          fontSize: 12,
                          fontWeight: 600,
                          lineHeight: 1.38,
                        }}
                      >
                        {jsonError}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cta-btn"
                    onClick={(e) => {
                      spawnRipple(e);
                      handleValidateAndSave();
                    }}
                  >
                    Validate &amp; Save Result
                  </button>
                </div>
              )}

              {/* STEP 4: COMPLETION SCORE CARD */}
              {wizardStep === 4 && lastSavedResult && (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span
                        className="tier-pill"
                        style={{
                          background:
                            lastSavedResult.result.status === 'mastered'
                              ? 'var(--ready-bg)'
                              : 'var(--weak-bg)',
                          color:
                            lastSavedResult.result.status === 'mastered'
                              ? 'var(--ready-ink)'
                              : 'var(--weak-ink)',
                        }}
                      >
                        <span className="tier-dot" />
                        {lastSavedResult.result.status === 'mastered'
                          ? `Mastered · ${lastSavedResult.result.scorePercent}%`
                          : `Flagged Weak · ${lastSavedResult.result.scorePercent}%`}
                      </span>

                      {lastSavedResult.newMistakesCount > 0 && (
                        <span className="tag-chip is-weak">
                          +{lastSavedResult.newMistakesCount} vaulted
                        </span>
                      )}
                    </div>

                    <h2 className="font-display" style={{ fontSize: 22, fontWeight: 600, marginTop: 8, lineHeight: 1.18 }}>
                      {currentTopic.title}
                    </h2>

                    {/* Knowledge vs Presentation Pillar Score Card */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 14 }}>
                      <div className="pillar-card">
                        <div className="pillar-head">
                          <span className="pillar-name">Knowledge</span>
                          <span className="pillar-val">
                            {lastSavedResult.result.pillarScores.knowledgePercent}%
                          </span>
                        </div>
                        <div className="pillar-track">
                          <div
                            className="pillar-bar"
                            style={{
                              width: `${lastSavedResult.result.pillarScores.knowledgePercent}%`,
                              background: 'var(--accent)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="pillar-card">
                        <div className="pillar-head">
                          <span className="pillar-name">Presentation</span>
                          <span className="pillar-val">
                            {lastSavedResult.result.pillarScores.presentationPercent}%
                          </span>
                        </div>
                        <div className="pillar-track">
                          <div
                            className="pillar-bar"
                            style={{
                              width: `${lastSavedResult.result.pillarScores.presentationPercent}%`,
                              background:
                                lastSavedResult.result.pillarScores.presentationPercent < 80
                                  ? 'var(--warn-bar)'
                                  : 'var(--accent)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <p style={{ marginTop: 12, padding: '10px 12px', borderRadius: 14, background: 'var(--surface-tint)', fontSize: 12.5, lineHeight: 1.48, color: 'var(--ink-secondary)' }}>
                      <strong style={{ color: 'var(--ink-primary)' }}>Examiner Note:</strong>{' '}
                      {lastSavedResult.result.examinerNote}
                    </p>

                    {jsonWarnings.length > 0 && (
                      <p style={{ marginTop: 8, fontSize: 11.5, color: 'var(--due-ink)' }}>
                        {jsonWarnings.join(' ')}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cta-btn"
                    onClick={(e) => {
                      spawnRipple(e);
                      runRollAnimation();
                    }}
                  >
                    Roll Next Target
                  </button>
                </div>
              )}
            </article>
          )}
        </div>
      </section>

      {/* Bottom Action Dock (Only visible on Roller mode, Step 0) */}
      {wizardStep === 0 && (
        <footer className="bottom-dock">
          <div className="cta-row">
            {!currentTopic || isShuffling ? (
              <button
                type="button"
                className="cta-btn"
                disabled={isShuffling}
                onClick={(e) => {
                  spawnRipple(e);
                  runRollAnimation();
                }}
              >
                <span className="cta-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                    <path d="m18 2 4 4-4 4" />
                    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                    <path d="m18 14 4 4-4 4" />
                  </svg>
                </span>
                <span>{isShuffling ? 'Shuffling...' : subjectMeta.rollLabel}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="cta-ghost-btn"
                  onClick={runRollAnimation}
                  title="Roll another topic"
                >
                  Re-roll
                </button>
                <button
                  type="button"
                  className="cta-btn"
                  onClick={(e) => {
                    spawnRipple(e);
                    startDrillWizard();
                  }}
                >
                  <span>Start M100 Drill →</span>
                </button>
              </>
            )}
          </div>

          <div className="dock-caption">
            <span>
              {studiedCountInPool} of {filteredPool.length} mastered in {subjectMeta.label}
            </span>
            <span>·</span>
            <button
              type="button"
              className="caption-link"
              onClick={() => setPickerOpen(true)}
            >
              Pick manually
            </button>
          </div>
        </footer>
      )}

      {/* Hidden Slide-Up Manual Syllabus Picker */}
      <ManualPickerSheet
        open={pickerOpen}
        subjectTheme={subjectTheme}
        onClose={() => setPickerOpen(false)}
        onSelectTopic={(topic) => {
          setCurrentTopic(topic);
          setWizardStep(0);
          setIsReCheckDrill(getDisplayStatus(topic.id) === 'recheck');
          setIsLanding(false);
          requestAnimationFrame(() => setIsLanding(true));
          audioEngine.playRevealChord(soundOn);
        }}
      />
    </>
  );
}

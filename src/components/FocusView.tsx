import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPromptForTopic,
  getFilteredTopics,
  getRollableTopicById,
  hasCustomSubFilter,
} from '../data/rollablePool';
import { useAcademiaStore } from '../store/useAcademiaStore';
import {
  DROPDOWN_SUBJECT_ORDER,
  SUBJECT_ICON_SVG_STRINGS,
  SUBJECT_THEME_MAP,
  SUBJECT_WATERMARK_SVG_STRINGS,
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
  onConsumeQuickRoll: () => void;
  onShufflingChange: (shuffling: boolean) => void;
}

type WizardStep = 0 | 1 | 2 | 3 | 4; // 0 = Roller, 1 = Prepare, 2 = Copy Prompt, 3 = Paste JSON, 4 = Done

interface AmbientMote {
  angle: number;
  radius: number;
  size: number;
  speed: number;
  phase: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  width: number;
  rgb: [number, number, number];
  delay: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  wobble: number;
  color: string;
  shape: 'pill' | 'star' | 'dot' | 'diamond';
  life: number;
  decay: number;
}

interface DrumSlotRefs {
  el: HTMLDivElement | null;
  wm: HTMLDivElement | null;
  icon: HTMLSpanElement | null;
  subj: HTMLSpanElement | null;
  chapter: HTMLDivElement | null;
  title: HTMLDivElement | null;
  summary: HTMLParagraphElement | null;
  branch: HTMLSpanElement | null;
  duration: HTMLSpanElement | null;
  boundId: string | null;
}

const MAX_ROLLS = 3;
const DRUM_SLOTS = [-2, -1, 0, 1, 2] as const;

/**
 * Continuous C2-smooth velocity-integrated spin profile (400 samples for 120Hz fluidity):
 *   1. Smooth wind-up pullback (-0.38 cards)
 *   2. High-energy surge + long silky exponential deceleration tail
 *   3. Magnetic detent overshoot (+0.15 cards) + damped cosine spring settle
 */
function buildSpinProfile(totalCards: number) {
  const N = 400;
  const pos = new Float32Array(N + 1);
  const vel = new Float32Array(N + 1);

  const uWindEnd = 0.1;
  const uGlideEnd = 0.84;
  const pullback = -0.38;
  const overshoot = 0.15;

  const glideStartIdx = Math.round(uWindEnd * N);
  const glideEndIdx = Math.round(uGlideEnd * N);

  // 1. Wind-up velocity (negative sine lobe)
  let windArea = 0;
  for (let i = 0; i <= glideStartIdx; i++) {
    const p = i / glideStartIdx;
    vel[i] = -Math.sin(Math.PI * p);
    if (i > 0) windArea += 0.5 * (vel[i - 1] + vel[i]) * (1 / N);
  }
  const windScale = pullback / (windArea || -1);
  for (let i = 0; i <= glideStartIdx; i++) vel[i] *= windScale;

  // 2. Main roll velocity (asymmetric surge + velvety long tail)
  let glideArea = 0;
  for (let i = glideStartIdx; i <= glideEndIdx; i++) {
    const s = (i - glideStartIdx) / (glideEndIdx - glideStartIdx);
    const v = Math.pow(s, 0.76) * Math.pow(1 - s, 2.12);
    vel[i] = v;
    if (i > glideStartIdx) glideArea += 0.5 * (vel[i - 1] + vel[i]) * (1 / N);
  }
  const glideDistance = totalCards + overshoot - pullback;
  const glideScale = glideDistance / (glideArea || 1);
  for (let i = glideStartIdx; i <= glideEndIdx; i++) vel[i] *= glideScale;

  // Integrate wind-up + glide
  pos[0] = 0;
  for (let i = 1; i <= glideEndIdx; i++) {
    pos[i] = pos[i - 1] + 0.5 * (vel[i - 1] + vel[i]) * (1 / N);
  }

  // 3. Magnetic detent spring settle from (totalCards + overshoot) back to exact totalCards
  for (let i = glideEndIdx + 1; i <= N; i++) {
    const p = (i - glideEndIdx) / (N - glideEndIdx);
    const envelope = Math.pow(1 - p, 2.3);
    const wave = Math.cos(p * Math.PI * 1.5);
    pos[i] = totalCards + overshoot * envelope * wave;
    vel[i] = (pos[i] - pos[i - 1]) * N;
  }
  pos[N] = totalCards;
  vel[N] = 0;

  let maxVel = 0.001;
  for (let i = 0; i <= N; i++) {
    if (Math.abs(vel[i]) > maxVel) maxVel = Math.abs(vel[i]);
  }

  return {
    sample(u: number) {
      const clamped = Math.max(0, Math.min(1, u));
      const f = clamped * N;
      const i0 = Math.floor(f);
      const i1 = Math.min(N, i0 + 1);
      const frac = f - i0;
      const p = pos[i0] + (pos[i1] - pos[i0]) * frac;
      const v = vel[i0] + (vel[i1] - vel[i0]) * frac;
      return { pos: p, vel: v, speedNorm: Math.abs(v) / maxVel };
    },
  };
}

function drawStar(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i * Math.PI) / 4;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
}

export function FocusView({
  subjectTheme,
  onSubjectThemeChange,
  incomingTarget,
  onClearIncomingTarget,
  quickRollTrigger,
  onConsumeQuickRoll,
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
    getFocusRollSession,
    recordRolledTopic,
    selectRolledTopic,
    resetFocusRolls,
  } = useAcademiaStore();

  const soundOn = state.preferences.soundOn;
  const subFilters = state.preferences.subFilters;

  // Persisted 3-roll session for the current subject (survives tab switches & reloads!)
  const rollSession = getFocusRollSession(subjectTheme);
  const rolledTopics = useMemo(
    () =>
      rollSession.rolledIds
        .map((id) => getRollableTopicById(id))
        .filter((t): t is RollableTopic => Boolean(t)),
    [rollSession.rolledIds]
  );

  const currentTopic = useMemo<RollableTopic | null>(() => {
    if (rollSession.selectedId) {
      const found = getRollableTopicById(rollSession.selectedId);
      if (found) return found;
    }
    if (rolledTopics.length > 0) {
      return rolledTopics[rolledTopics.length - 1];
    }
    return null;
  }, [rollSession.selectedId, rolledTopics]);

  const rollsUsed = rolledTopics.length;
  const rollsLocked = rollsUsed >= MAX_ROLLS;

  // Kinetic 3D roller visual state
  const [isSpinning, setIsSpinning] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [justRevealed, setJustRevealed] = useState(false);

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

  // DOM & Animation Refs (zero-re-render 60/120fps engine)
  const focusShellRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topicCardRef = useRef<HTMLElement | null>(null);
  const ctaProgressRef = useRef<HTMLSpanElement | null>(null);
  const ctaIconRef = useRef<HTMLSpanElement | null>(null);
  const drumSlotsRef = useRef<DrumSlotRefs[]>(
    DRUM_SLOTS.map(() => ({
      el: null,
      wm: null,
      icon: null,
      subj: null,
      chapter: null,
      title: null,
      summary: null,
      branch: null,
      duration: null,
      boundId: null,
    }))
  );

  // Live continuous FX state mutated inside RAF loops
  const fxStateRef = useRef({
    subject: subjectTheme,
    isSpinning: false,
    wizardActive: false,
    energy: 0,
    spinVel: 0,
    direction: 1 as 1 | -1,
    bgW: 360,
    bgH: 640,
    astroAngleA: 0,
    astroAngleB: 0,
    astroAngleC: 0,
    ambientMotes: Array.from({ length: 24 }, (_, i): AmbientMote => {
      const f1 = ((i * 0.61803398875) % 1);
      const f2 = ((i * 0.38196601125 + 0.27) % 1);
      const f3 = ((i * 0.7548776662 + 0.13) % 1);
      return {
        angle: (Math.PI * 2 * i) / 24 + f1 * 0.3,
        radius: 96 + f2 * 82,
        size: 1.4 + f3 * 2.2,
        speed: 0.14 + f1 * 0.22,
        phase: f2 * Math.PI * 2,
      };
    }),
    shockwaves: [] as Shockwave[],
    confetti: [] as ConfettiPiece[],
  });

  const spinRafRef = useRef<number | null>(null);
  const recentIdsRef = useRef<string[]>([]);
  const soundOnRef = useRef(soundOn);
  const revealTimeoutRef = useRef<number | null>(null);

  // Pointer swipe/flick gesture state
  const pointerRef = useRef({
    active: false,
    startY: 0,
    lastY: 0,
    lastT: 0,
    velocity: 0,
    movedEnough: false,
  });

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

  // Keep refs synced with latest React values
  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    fxStateRef.current.subject = subjectTheme;
  }, [subjectTheme]);

  useEffect(() => {
    fxStateRef.current.wizardActive = wizardStep > 0;
  }, [wizardStep]);

  useEffect(() => {
    onShufflingChange(isSpinning);
  }, [isSpinning, onShufflingChange]);

  // Trigger clean reveal bloom animation on card
  const triggerCardRevealPulse = useCallback(() => {
    if (revealTimeoutRef.current) window.clearTimeout(revealTimeoutRef.current);
    setJustRevealed(false);
    requestAnimationFrame(() => {
      setJustRevealed(true);
      revealTimeoutRef.current = window.setTimeout(() => {
        setJustRevealed(false);
      }, 820);
    });
  }, []);

  // Dual shockwave + 42-particle multi-shape confetti burst
  const triggerShockwaveAndBurst = useCallback((themeKey: ThemeSubjectKey) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const fx = fxStateRef.current;
    const meta = SUBJECT_THEME_MAP[themeKey] || SUBJECT_THEME_MAP.science;
    const cx = fx.bgW * 0.5;
    const cy = fx.bgH * 0.45;

    fx.shockwaves.push(
      { x: cx, y: cy, r: 64, maxR: 235, alpha: 0.52, width: 3.2, rgb: meta.rgb, delay: 0 },
      { x: cx, y: cy, r: 54, maxR: 202, alpha: 0.34, width: 1.8, rgb: meta.rgb, delay: 0.08 }
    );

    const shapes: ConfettiPiece['shape'][] = ['pill', 'star', 'dot', 'diamond'];
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.24;
      const speed = 2.6 + Math.random() * 5.2;
      const edgeR = 38 + Math.random() * 44;
      fx.confetti.push({
        x: cx + Math.cos(angle) * edgeR * 0.9,
        y: cy + Math.sin(angle) * edgeR * 1.05,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 3.2 + Math.random() * 4.4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.24,
        wobble: Math.random() * Math.PI * 2,
        color: meta.accentPalette[i % meta.accentPalette.length],
        shape: shapes[i % shapes.length],
        life: 1,
        decay: 0.015 + Math.random() * 0.011,
      });
    }
  }, []);

  // Continuous Background Astrolabe + Vortex + Shockwave + Foreground Confetti RAF loop
  useEffect(() => {
    const shell = focusShellRef.current;
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!shell || !bgCanvas || !fgCanvas) return;

    const bgCtx = bgCanvas.getContext('2d');
    const fgCtx = fgCanvas.getContext('2d');
    if (!bgCtx || !fgCtx) return;

    const syncCanvasSizes = () => {
      const rect = shell.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      fxStateRef.current.bgW = rect.width;
      fxStateRef.current.bgH = rect.height;
      bgCanvas.width = Math.round(rect.width * dpr);
      bgCanvas.height = Math.round(rect.height * dpr);
      fgCanvas.width = Math.round(rect.width * dpr);
      fgCanvas.height = Math.round(rect.height * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSizes();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncCanvasSizes) : null;
    ro?.observe(shell);
    window.addEventListener('resize', syncCanvasSizes);

    let rafId = 0;
    let lastTime = performance.now();

    const renderFxLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const fx = fxStateRef.current;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const meta = SUBJECT_THEME_MAP[fx.subject] || SUBJECT_THEME_MAP.science;
      const [r, g, b] = meta.rgb;
      const cx = fx.bgW * 0.5;
      const cy = fx.bgH * 0.45;

      if (!fx.isSpinning) {
        fx.energy += (0 - fx.energy) * Math.min(1, dt * 4.5);
        fx.spinVel += (0 - fx.spinVel) * Math.min(1, dt * 5);
      }

      const dir = fx.direction;
      const spinBoost = fx.spinVel;
      if (!reduced) {
        fx.astroAngleA += dt * (0.14 + spinBoost * 3.8) * dir;
        fx.astroAngleB -= dt * (0.1 + spinBoost * 2.5) * dir;
        fx.astroAngleC += dt * (0.06 + spinBoost * 1.4) * dir;
      }

      bgCtx.clearRect(0, 0, fx.bgW, fx.bgH);

      // Render subtle astrolabe rings & motes when on roller stage (dimmer when wizard open)
      const stageFade = fx.wizardActive ? 0.35 : 1;
      const energy = fx.energy;
      const baseScale = 1 + energy * 0.075;

      if (energy > 0.01) {
        const aura = bgCtx.createRadialGradient(cx, cy, 18, cx, cy, 184 * baseScale);
        aura.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.18 * energy})`);
        aura.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.07 * energy})`);
        aura.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        bgCtx.fillStyle = aura;
        bgCtx.beginPath();
        bgCtx.arc(cx, cy, 184 * baseScale, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Outer delicate tick ring
      bgCtx.save();
      bgCtx.translate(cx, cy);
      bgCtx.rotate(fx.astroAngleA);
      const rOuter = Math.min(162, fx.bgW * 0.43) * baseScale;
      bgCtx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.13 + energy * 0.22) * stageFade})`;
      bgCtx.lineWidth = 1.2;
      bgCtx.setLineDash([3, 10]);
      bgCtx.beginPath();
      bgCtx.arc(0, 0, rOuter, 0, Math.PI * 2);
      bgCtx.stroke();
      bgCtx.setLineDash([]);

      // Two glowing orbital sweep arcs on outer ring
      bgCtx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.22 + energy * 0.45) * stageFade})`;
      bgCtx.lineWidth = 2.2;
      bgCtx.lineCap = 'round';
      bgCtx.beginPath();
      bgCtx.arc(0, 0, rOuter, -0.4, 0.55 + energy * 0.7);
      bgCtx.stroke();
      bgCtx.beginPath();
      bgCtx.arc(0, 0, rOuter, Math.PI - 0.35, Math.PI + 0.5 + energy * 0.6);
      bgCtx.stroke();
      bgCtx.restore();

      // Middle counter-rotating segmented ring + compass beads
      bgCtx.save();
      bgCtx.translate(cx, cy);
      bgCtx.rotate(fx.astroAngleB);
      const rMid = rOuter * 0.88 * (1 + energy * 0.045);
      bgCtx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.09 + energy * 0.24) * stageFade})`;
      bgCtx.lineWidth = 1.1;
      for (let i = 0; i < 4; i++) {
        const a0 = (i * Math.PI) / 2 + 0.16;
        const a1 = a0 + 0.92;
        bgCtx.beginPath();
        bgCtx.arc(0, 0, rMid, a0, a1);
        bgCtx.stroke();
      }
      bgCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.32 + energy * 0.5) * stageFade})`;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        bgCtx.beginPath();
        bgCtx.arc(Math.cos(a) * rMid, Math.sin(a) * rMid, i === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.restore();

      // Orbital motes stretching into comet streaks at peak velocity
      if (!reduced && !fx.wizardActive) {
        bgCtx.save();
        bgCtx.translate(cx, cy);
        for (const m of fx.ambientMotes) {
          m.angle += dt * (m.speed + spinBoost * 3.2) * dir;
          const rad = m.radius * (1 + energy * 0.14) + Math.sin(now * 0.0018 + m.phase) * 4;
          const x = Math.cos(m.angle) * rad;
          const y = Math.sin(m.angle) * rad;
          const alpha = 0.14 + energy * 0.42;

          if (spinBoost > 0.18) {
            const tailAngle = m.angle - dir * Math.min(0.32, spinBoost * 0.22);
            const tx = Math.cos(tailAngle) * rad;
            const ty = Math.sin(tailAngle) * rad;
            bgCtx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.75})`;
            bgCtx.lineWidth = m.size * 0.9;
            bgCtx.lineCap = 'round';
            bgCtx.beginPath();
            bgCtx.moveTo(tx, ty);
            bgCtx.lineTo(x, y);
            bgCtx.stroke();
          } else {
            bgCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            bgCtx.beginPath();
            bgCtx.arc(x, y, m.size, 0, Math.PI * 2);
            bgCtx.fill();
          }
        }
        bgCtx.restore();
      }

      // Dual staggered shockwave rings on lock-in
      for (let i = fx.shockwaves.length - 1; i >= 0; i--) {
        const sw = fx.shockwaves[i];
        if (sw.delay > 0) {
          sw.delay -= dt;
          continue;
        }
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 6.5) + dt * 55;
        const progress = Math.min(1, (sw.r - 54) / (sw.maxR - 54));
        const a = sw.alpha * Math.pow(1 - progress, 1.8);
        if (a <= 0.005 || sw.r >= sw.maxR) {
          fx.shockwaves.splice(i, 1);
          continue;
        }
        bgCtx.strokeStyle = `rgba(${sw.rgb[0]}, ${sw.rgb[1]}, ${sw.rgb[2]}, ${a})`;
        bgCtx.lineWidth = sw.width * (1 - progress * 0.55);
        bgCtx.beginPath();
        bgCtx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        bgCtx.stroke();
      }

      // Foreground Celebration Confetti
      fgCtx.clearRect(0, 0, fx.bgW, fx.bgH);
      for (let i = fx.confetti.length - 1; i >= 0; i--) {
        const p = fx.confetti[i];
        p.wobble += dt * 7;
        p.x += p.vx + Math.sin(p.wobble) * 0.35;
        p.y += p.vy;
        p.vx *= 0.945;
        p.vy = p.vy * 0.95 + 0.085;
        p.rot += p.vr;
        p.life -= p.decay;

        if (p.life <= 0) {
          fx.confetti.splice(i, 1);
          continue;
        }

        fgCtx.save();
        fgCtx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.15));
        fgCtx.translate(p.x, p.y);
        fgCtx.rotate(p.rot);
        fgCtx.fillStyle = p.color;

        if (p.shape === 'dot') {
          fgCtx.beginPath();
          fgCtx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          fgCtx.fill();
        } else if (p.shape === 'star') {
          drawStar(fgCtx, p.size * 0.85);
        } else if (p.shape === 'diamond') {
          fgCtx.beginPath();
          fgCtx.moveTo(0, -p.size * 0.75);
          fgCtx.lineTo(p.size * 0.55, 0);
          fgCtx.lineTo(0, p.size * 0.75);
          fgCtx.lineTo(-p.size * 0.55, 0);
          fgCtx.closePath();
          fgCtx.fill();
        } else {
          const w = p.size * 1.7;
          const h = p.size * 0.62;
          const rad = h / 2;
          fgCtx.beginPath();
          if (typeof fgCtx.roundRect === 'function') {
            fgCtx.roundRect(-w / 2, -h / 2, w, h, rad);
          } else {
            fgCtx.rect(-w / 2, -h / 2, w, h);
          }
          fgCtx.fill();
        }
        fgCtx.restore();
      }

      rafId = requestAnimationFrame(renderFxLoop);
    };

    rafId = requestAnimationFrame(renderFxLoop);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncCanvasSizes);
    };
  }, []);

  // Cleanup active spin/reveal timers on unmount
  useEffect(() => {
    return () => {
      if (spinRafRef.current) cancelAnimationFrame(spinRafRef.current);
      if (revealTimeoutRef.current) window.clearTimeout(revealTimeoutRef.current);
    };
  }, []);

  // Optional 25-min study timer in Step 1
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          audioEngine.playMagneticLockChime(soundOnRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Cancel any in-flight spin cleanly
  const cancelActiveSpin = useCallback(() => {
    if (spinRafRef.current) {
      cancelAnimationFrame(spinRafRef.current);
      spinRafRef.current = null;
    }
    fxStateRef.current.isSpinning = false;
    setIsSpinning(false);
    setIsLocking(false);
    if (ctaProgressRef.current) ctaProgressRef.current.style.transform = 'scaleX(0)';
    if (ctaIconRef.current) ctaIconRef.current.style.transform = 'rotate(0deg)';
  }, []);

  // Handle incoming target routed from Dashboard / Mistake Vault
  useEffect(() => {
    if (!incomingTarget) return;
    const { topic, isReCheck, autoStartWizard } = incomingTarget;
    cancelActiveSpin();
    selectRolledTopic(topic.themeKey, topic.id);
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
    triggerCardRevealPulse();
    onClearIncomingTarget();
  }, [
    incomingTarget,
    cancelActiveSpin,
    selectRolledTopic,
    triggerCardRevealPulse,
    onClearIncomingTarget,
  ]);

  // Direct DOM slot binding for zero-React-re-render 120fps spin
  const bindDrumSlot = useCallback((slot: DrumSlotRefs, topic: RollableTopic) => {
    if (slot.boundId === topic.id) return;
    slot.boundId = topic.id;
    const meta = SUBJECT_THEME_MAP[topic.themeKey] || SUBJECT_THEME_MAP.science;
    if (slot.wm) slot.wm.innerHTML = SUBJECT_WATERMARK_SVG_STRINGS[topic.themeKey];
    if (slot.icon) slot.icon.innerHTML = SUBJECT_ICON_SVG_STRINGS[topic.themeKey];
    if (slot.subj) slot.subj.textContent = meta.short;
    if (slot.chapter) slot.chapter.textContent = topic.chapter;
    if (slot.title) slot.title.textContent = topic.title;
    if (slot.summary) slot.summary.textContent = topic.summary;
    if (slot.branch) slot.branch.textContent = topic.branch;
    if (slot.duration) slot.duration.textContent = topic.duration;
  }, []);

  // Weighted smart picker: excludes already-rolled IDs in this 3-roll session!
  const pickNextTopic = useCallback(
    (excludeIds: string[]): RollableTopic => {
      const pool = filteredPool;
      const unmastered = pool.filter((t) => getDisplayStatus(t.id) !== 'mastered');
      const baseSource = unmastered.length > 0 ? unmastered : pool;

      const withoutRolled = baseSource.filter((t) => !excludeIds.includes(t.id));
      const poolWithoutRolled = pool.filter((t) => !excludeIds.includes(t.id));
      const candidates =
        withoutRolled.length > 0
          ? withoutRolled
          : poolWithoutRolled.length > 0
            ? poolWithoutRolled
            : baseSource;

      const withoutCurrent = currentTopic
        ? candidates.filter((t) => t.id !== currentTopic.id)
        : candidates;
      const primary = withoutCurrent.length > 0 ? withoutCurrent : candidates;

      const nonRecent = primary.filter((t) => !recentIdsRef.current.slice(-4).includes(t.id));
      const finalPool = nonRecent.length > 0 ? nonRecent : primary;

      const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
      recentIdsRef.current.push(chosen.id);
      if (recentIdsRef.current.length > 12) recentIdsRef.current.shift();
      return chosen;
    },
    [filteredPool, getDisplayStatus, currentTopic]
  );

  // Silky 60/120fps 3D Cylindrical Roller Animation
  const launchKineticSpin = useCallback(
    (direction: 1 | -1 = 1, extraMomentum = 0, ignoreLock = false) => {
      if (fxStateRef.current.isSpinning || filteredPool.length === 0) return;
      if (!ignoreLock && rollsUsed >= MAX_ROLLS) return;

      setMenuOpen(false);
      setFilterOpen(false);
      setWizardStep(0);
      setIsReCheckDrill(false);
      setLastSavedResult(null);
      setJsonInput('');
      setJsonError(null);
      setJsonWarnings([]);

      const activeSubject = subjectTheme;
      const excludeIds = ignoreLock ? [] : rollSession.rolledIds;
      const targetTopic = pickNextTopic(excludeIds);

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        recordRolledTopic(activeSubject, targetTopic.id);
        triggerCardRevealPulse();
        audioEngine.playMagneticLockChime(soundOnRef.current);
        return;
      }

      fxStateRef.current.isSpinning = true;
      fxStateRef.current.direction = direction >= 0 ? 1 : -1;
      setIsSpinning(true);
      setIsLocking(false);
      setJustRevealed(false);

      // Build cylinder reel where index 0 is starting topic and index `totalCards` is exact target
      const pool = filteredPool;
      const startTopic = currentTopic ?? pool[Math.floor(Math.random() * pool.length)];
      const totalCards = Math.round(17 + Math.min(7, extraMomentum * 6) + Math.random() * 3);
      const reel: RollableTopic[] = new Array(totalCards + 6);

      let prevId = startTopic.id;
      for (let i = -3; i < totalCards + 3; i++) {
        const arrIdx = i + 3;
        if (i === 0) {
          reel[arrIdx] = startTopic;
          prevId = startTopic.id;
        } else if (i === totalCards) {
          reel[arrIdx] = targetTopic;
          prevId = targetTopic.id;
        } else {
          let pick = pool[Math.floor(Math.random() * pool.length)];
          if (pool.length > 2) {
            let guard = 0;
            while (
              (pick.id === prevId || (i === totalCards - 1 && pick.id === targetTopic.id)) &&
              guard < 10
            ) {
              pick = pool[Math.floor(Math.random() * pool.length)];
              guard++;
            }
          }
          reel[arrIdx] = pick;
          prevId = pick.id;
        }
      }

      const profile = buildSpinProfile(totalCards);
      const durationMs = 2250 + Math.min(340, extraMomentum * 240);
      const startTime = performance.now();
      let lastCrossedIndex = 0;
      let lockEffectsFired = false;

      // Reset slot cache so every slot binds cleanly
      drumSlotsRef.current.forEach((slot) => {
        slot.boundId = null;
      });
      audioEngine.playWindUp(soundOnRef.current);

      const frame = (now: number) => {
        const elapsed = now - startTime;
        const u = Math.min(1, elapsed / durationMs);
        const { pos, speedNorm } = profile.sample(u);

        fxStateRef.current.energy = Math.max(
          0.28,
          Math.min(1, speedNorm * 1.18 + (u > 0.85 ? (0.55 * (1 - u)) / 0.15 : 0))
        );
        fxStateRef.current.spinVel = speedNorm;

        // Live progress fill & rotating CTA icon synced directly to cylinder angle
        if (ctaProgressRef.current) {
          ctaProgressRef.current.style.transform = `scaleX(${Math.min(1, u * 1.06)})`;
        }
        if (ctaIconRef.current) {
          const iconAngle = pos * 90 * fxStateRef.current.direction;
          ctaIconRef.current.style.transform = `rotate(${iconAngle}deg)`;
        }

        // Precision kalimba ratchet tick every time a card crosses dead center
        const crossed = Math.round(pos);
        if (crossed !== lastCrossedIndex && u > 0.1 && u < 0.85) {
          lastCrossedIndex = crossed;
          audioEngine.playRatchetTick(
            Math.min(1, crossed / totalCards),
            speedNorm,
            soundOnRef.current
          );
        }

        // Magnetic detent shockwave, confetti, and major-9th chime right as it locks in!
        if (!lockEffectsFired && u >= 0.845) {
          lockEffectsFired = true;
          setIsLocking(true);
          audioEngine.playMagneticLockChime(soundOnRef.current);
          triggerShockwaveAndBurst(targetTopic.themeKey);
        }

        // Position all 5 curved 3D drum cards continuously
        const baseIndex = Math.round(pos);
        const frac = pos - baseIndex;
        const blurPx = speedNorm > 0.28 ? ((speedNorm - 0.28) / 0.72) * 2.0 : 0;

        for (let s = 0; s < DRUM_SLOTS.length; s++) {
          const k = DRUM_SLOTS[s];
          const slotNode = drumSlotsRef.current[s];
          if (!slotNode?.el) continue;

          const reelIdx = Math.max(0, Math.min(reel.length - 1, baseIndex + k + 3));
          bindDrumSlot(slotNode, reel[reelIdx]);

          const offset = (k - frac) * fxStateRef.current.direction;
          const absOff = Math.abs(offset);

          const angleDeg = offset * 33;
          const rad = (angleDeg * Math.PI) / 180;
          const y = Math.sin(rad) * 232;
          const z = (Math.cos(rad) - 1) * 188;
          const rotX = -angleDeg * 0.76;
          const scale = Math.max(0.74, 1 - absOff * 0.088);
          const opacity = Math.max(0, Math.min(1, 1 - Math.pow(absOff / 2.2, 1.85)));

          slotNode.el.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          slotNode.el.style.opacity = opacity.toFixed(3);
          slotNode.el.style.zIndex = String(Math.round(50 - absOff * 12));
          slotNode.el.style.filter =
            blurPx > 0.08 ? `blur(${(blurPx * (0.55 + absOff * 0.35)).toFixed(2)}px)` : 'none';
          slotNode.el.style.setProperty('--tilt-glow', Math.min(0.85, absOff * 0.38).toFixed(2));
          slotNode.el.classList.toggle('is-center-slot', absOff < 0.32);
        }

        if (u < 1) {
          spinRafRef.current = requestAnimationFrame(frame);
        } else {
          spinRafRef.current = null;
          fxStateRef.current.isSpinning = false;
          recordRolledTopic(activeSubject, targetTopic.id);
          setIsSpinning(false);
          setIsLocking(false);
          if (ctaProgressRef.current) ctaProgressRef.current.style.transform = 'scaleX(0)';
          if (ctaIconRef.current) ctaIconRef.current.style.transform = 'rotate(0deg)';
          triggerCardRevealPulse();
        }
      };

      spinRafRef.current = requestAnimationFrame(frame);
    },
    [
      filteredPool,
      rollsUsed,
      subjectTheme,
      rollSession.rolledIds,
      pickNextTopic,
      currentTopic,
      recordRolledTopic,
      triggerCardRevealPulse,
      triggerShockwaveAndBurst,
      bindDrumSlot,
    ]
  );

  // Support explicit one-time PWA Quick-Roll shortcut (`/?quickroll=1`), NEVER on tab switches
  useEffect(() => {
    if (quickRollTrigger <= 0) return;
    onConsumeQuickRoll();
    if (rollsUsed < MAX_ROLLS) {
      const timer = window.setTimeout(() => launchKineticSpin(1, 0.2), 180);
      return () => window.clearTimeout(timer);
    }
  }, [quickRollTrigger, onConsumeQuickRoll, rollsUsed, launchKineticSpin]);

  // Keyboard shortcuts (`R` to roll when unlocked & on Step 0, `Escape` to close popovers)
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
        !rollsLocked &&
        e.key.toLowerCase() === 'r' &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        launchKineticSpin(1, 0.2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, filterOpen, pickerOpen, wizardStep, rollsLocked, launchKineticSpin]);

  // Tactile swipe / flick pointer handlers on resting card
  const handleCardPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (isSpinning || menuOpen || filterOpen || wizardStep !== 0) return;
    const card = topicCardRef.current;
    if (!card) return;
    pointerRef.current = {
      active: true,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: performance.now(),
      velocity: 0,
      movedEnough: false,
    };
    card.style.transition = 'none';
    try {
      card.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const ptr = pointerRef.current;
    const card = topicCardRef.current;
    if (!ptr.active || !card) return;

    const dy = e.clientY - ptr.startY;
    const now = performance.now();
    const dt = Math.max(8, now - ptr.lastT);
    ptr.velocity = (e.clientY - ptr.lastY) / dt;
    ptr.lastY = e.clientY;
    ptr.lastT = now;

    if (Math.abs(dy) > 7) ptr.movedEnough = true;

    if (rollsLocked) {
      // Gentle locked rubber-band resistance (communicates 3/3 lock physically)
      const rubberY = Math.max(-10, Math.min(10, dy * 0.12));
      card.style.transform = `translate3d(0, ${rubberY.toFixed(1)}px, 0) scale(0.992)`;
      return;
    }

    const dampedY = Math.max(-36, Math.min(36, dy * 0.34));
    const tiltX = Math.max(-10, Math.min(10, -dampedY * 0.24));
    card.style.transform = `translate3d(0, ${dampedY.toFixed(1)}px, 0) rotateX(${tiltX.toFixed(1)}deg) scale(0.985)`;
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const ptr = pointerRef.current;
    const card = topicCardRef.current;
    if (!ptr.active) return;
    ptr.active = false;
    if (card) {
      card.style.transition = '';
      card.style.transform = '';
      try {
        card.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    if (rollsLocked) return;

    const dy = e.clientY - ptr.startY;
    if (!ptr.movedEnough) {
      launchKineticSpin(1, 0.12);
    } else if (Math.abs(dy) > 18 || Math.abs(ptr.velocity) > 0.25) {
      const dir: 1 | -1 = dy < 0 ? 1 : -1;
      const momentum = Math.min(1.4, Math.abs(ptr.velocity) * 0.85);
      launchKineticSpin(dir, momentum);
    }
  };

  const handleCardPointerCancel = () => {
    const ptr = pointerRef.current;
    const card = topicCardRef.current;
    if (!ptr.active) return;
    ptr.active = false;
    if (card) {
      card.style.transition = '';
      card.style.transform = '';
    }
  };

  // Switch subject cleanly (each subject remembers its own persisted roll session!)
  const handleSelectSubject = (next: ThemeSubjectKey) => {
    setMenuOpen(false);
    setFilterOpen(false);
    if (next !== subjectTheme) {
      cancelActiveSpin();
      onSubjectThemeChange(next);
      setWizardStep(0);
      setIsReCheckDrill(false);
      audioEngine.playRatchetTick(0.7, 0.2, soundOn);
    }
  };

  // Reset current subject's rolled picks back to 0/3 mystery card
  const handleResetRolls = () => {
    if (isSpinning) return;
    resetFocusRolls(subjectTheme);
    setWizardStep(0);
    setIsReCheckDrill(false);
    setJustRevealed(false);
    audioEngine.playRatchetTick(0.25, 0.4, soundOn);
  };

  // Select one of the 3 rolled picks to focus on the main card
  const handleSelectRolledSlot = (topic: RollableTopic) => {
    if (isSpinning) return;
    if (currentTopic?.id === topic.id) return;
    selectRolledTopic(subjectTheme, topic.id);
    setIsReCheckDrill(getDisplayStatus(topic.id) === 'recheck');
    triggerCardRevealPulse();
    audioEngine.playRatchetTick(0.78, 0.15, soundOn);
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

  // Start M100 Drill Wizard for selected topic
  const startDrillWizard = () => {
    if (!currentTopic || isSpinning) return;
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
    audioEngine.playRatchetTick(0.85, 0.15, soundOn);
  };

  const activeProgress = currentTopic ? getProgress(currentTopic.id) : undefined;
  const activeStatus = currentTopic ? getDisplayStatus(currentTopic.id) : 'untouched';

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
      audioEngine.playRatchetTick(0.95, 0.1, soundOn);
      window.setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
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
      audioEngine.playMagneticLockChime(soundOn);
      triggerShockwaveAndBurst(currentTopic.themeKey);
    }
  };

  // Sub-filter toggle helpers
  const toggleBranchFilter = <K extends 'science' | 'sst' | 'english' | 'hindi'>(
    group: K,
    key: keyof SubjectSubFilters[K]
  ) => {
    updateSubFilters((prev) => {
      const nextGroup = { ...prev[group], [key]: !prev[group][key] };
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
    <div
      ref={focusShellRef}
      className={`focus-shell ${isSpinning ? 'is-spinning' : ''} ${isLocking ? 'is-locking' : ''}`}
    >
      {/* Continuous Background Astrolabe + Vortex + Shockwaves */}
      <canvas ref={bgCanvasRef} id="bg-fx-canvas" aria-hidden="true" />
      {/* Foreground Multi-Shape Celebration Confetti */}
      <canvas ref={fgCanvasRef} id="fg-fx-canvas" aria-hidden="true" />

      {/* Top Controls: Subject Dropdown + Sub-filter (⋮) + Manual List + Sound */}
      <section className="top-controls" aria-label="Subject selection and controls">
        <div className="dropdown-wrap">
          <button
            type="button"
            className="dropdown-trigger"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            disabled={isSpinning}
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
            disabled={isSpinning}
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
          disabled={isSpinning}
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
            if (next) audioEngine.playRatchetTick(0.8, 0.15, true);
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

      {/* Centerpiece 3D Kinetic Stage */}
      <section
        className={`stage ${wizardStep === 0 ? 'is-roller-stage' : 'is-wizard-stage'}`}
        aria-live="polite"
      >
        {/* Magnetic Focal Brackets (glow during spin and pulse on lock-in) */}
        {wizardStep === 0 && (
          <div className="focal-brackets" aria-hidden="true">
            <span className="focal-bracket-side left" />
            <span className="focal-bracket-side right" />
          </div>
        )}

        {/* Layered Deck + 5-Slot 3D Cylindrical Drum + Active Card / Progressive Wizard */}
        <div className={`deck-wrap ${wizardStep > 0 ? 'is-wizard' : ''}`}>
          <div className="deck-ghost ghost-2" aria-hidden="true" />
          <div className="deck-ghost ghost-1" aria-hidden="true" />

          {/* 5-Slot 3D Cylindrical Roller Layer (active during spin at 60/120fps) */}
          {wizardStep === 0 && (
            <div className="drum-layer" aria-hidden="true">
              {DRUM_SLOTS.map((slotKey, idx) => (
                <div
                  key={slotKey}
                  className="study-card drum-card"
                  ref={(el) => {
                    drumSlotsRef.current[idx].el = el;
                  }}
                >
                  <div
                    className="card-watermark"
                    ref={(el) => {
                      drumSlotsRef.current[idx].wm = el;
                    }}
                  />
                  <div className="card-top">
                    <span className="card-subject-pill">
                      <span
                        style={{ display: 'inline-flex' }}
                        ref={(el) => {
                          drumSlotsRef.current[idx].icon = el;
                        }}
                      />
                      <span
                        ref={(el) => {
                          drumSlotsRef.current[idx].subj = el;
                        }}
                      />
                    </span>
                  </div>
                  <div className="card-body">
                    <div
                      className="topic-chapter-kicker"
                      ref={(el) => {
                        drumSlotsRef.current[idx].chapter = el;
                      }}
                    />
                    <div
                      className="topic-title"
                      ref={(el) => {
                        drumSlotsRef.current[idx].title = el;
                      }}
                    />
                    <p
                      className="topic-summary"
                      ref={(el) => {
                        drumSlotsRef.current[idx].summary = el;
                      }}
                    />
                  </div>
                  <div className="card-footer">
                    <span className="footer-tag">
                      <span className="footer-dot" />
                      <span
                        ref={(el) => {
                          drumSlotsRef.current[idx].branch = el;
                        }}
                      />
                    </span>
                    <span
                      className="footer-time"
                      ref={(el) => {
                        drumSlotsRef.current[idx].duration = el;
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* MODE A: RESTING ROLLER CARD (Step 0) */}
          {wizardStep === 0 && (
            <article
              ref={topicCardRef}
              className={`study-card topic-card ${justRevealed ? 'just-revealed' : ''} ${
                rollsLocked ? 'is-locked-card' : ''
              }`}
              onPointerDown={handleCardPointerDown}
              onPointerMove={handleCardPointerMove}
              onPointerUp={handleCardPointerUp}
              onPointerCancel={handleCardPointerCancel}
              title={
                rollsLocked
                  ? '3/3 rolls used — pick one of your 3 rolled targets below or Reset'
                  : currentTopic
                    ? 'Swipe or tap card to roll next target'
                    : 'Tap or swipe to draw your first target'
              }
            >
              <div className="card-sheen" aria-hidden="true" />
              <div className="card-watermark" aria-hidden="true">
                <SubjectWatermark themeKey={currentTopic ? currentTopic.themeKey : subjectTheme} />
              </div>

              {!currentTopic ? (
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
                      0 / {MAX_ROLLS} Rolls
                    </span>
                  </div>

                  <div className="card-body" style={{ textAlign: 'center', padding: '14px 4px' }}>
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 19,
                        background: 'var(--surface-pill)',
                        color: 'var(--accent)',
                        display: 'grid',
                        placeItems: 'center',
                        margin: '0 auto 14px',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)',
                      }}
                    >
                      <SubjectIcon themeKey={subjectTheme} size={24} />
                    </div>
                    <h1 className="topic-title" style={{ fontSize: 23.5 }}>
                      Ready for your next target?
                    </h1>
                    <p className="topic-summary" style={{ marginTop: 8 }}>
                      Swipe or tap to roll up to {MAX_ROLLS} targets from {filteredPool.length}{' '}
                      {subjectTheme === 'math' ? 'board chapters' : 'CBSE board items'}.
                    </p>
                  </div>

                  <div className="card-footer">
                    <span className="footer-tag">
                      <span className="footer-dot" aria-hidden="true" />
                      <span>
                        {studiedCountInPool}/{filteredPool.length} mastered
                      </span>
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      Pick 1 of 3 · M100
                    </span>
                  </div>
                </>
              ) : (
                /* LANDED / SELECTED TARGET CARD */
                <>
                  <div className="card-top">
                    <span className="card-subject-pill">
                      <SubjectIcon themeKey={currentTopic.themeKey} size={14} />
                      <span>{SUBJECT_THEME_MAP[currentTopic.themeKey].short}</span>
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
                    <div className="topic-chapter-kicker">{currentTopic.chapter}</div>
                    <h1 className="topic-title">{currentTopic.title}</h1>
                    <p className="topic-summary">{currentTopic.summary}</p>
                  </div>

                  <div className="card-footer">
                    <span className="footer-tag">
                      <span className="footer-dot" aria-hidden="true" />
                      <span>{currentTopic.branch}</span>
                    </span>
                    <span className="footer-time">
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <span>{currentTopic.duration}</span>
                    </span>
                  </div>
                </>
              )}
            </article>
          )}

          {/* MODE B: PROGRESSIVE STEP-BY-STEP M100 WIZARD (Steps 1-4) */}
          {wizardStep > 0 && currentTopic && (
            <article className="study-card topic-card is-wizard-card">
              <div className="card-watermark" aria-hidden="true">
                <SubjectWatermark themeKey={currentTopic.themeKey} />
              </div>

              {/* Wizard Card Top Header: Subtle Back + Step Pill */}
              <div className="card-top" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 4) {
                      resetFocusRolls(subjectTheme);
                      setWizardStep(0);
                    } else if (wizardStep === 1) {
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
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--ink-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {isReCheckDrill
                        ? '7-Day Retention Re-Check'
                        : `${currentTopic.subject} · ${currentTopic.branch}`}
                    </div>
                    <h2
                      className="font-display"
                      style={{
                        fontSize: 22,
                        fontWeight: 600,
                        lineHeight: 1.18,
                        marginTop: 4,
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {currentTopic.title}
                    </h2>

                    {isReCheckDrill ? (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '11px 12px',
                          borderRadius: 15,
                          background: 'var(--due-bg)',
                          color: 'var(--due-ink)',
                          fontSize: 12.5,
                          fontWeight: 600,
                          lineHeight: 1.45,
                        }}
                      >
                        2 sharp board-level recall questions. Score 80%+ to refresh mastery, or
                        demote back to Weak for tomorrow.
                      </div>
                    ) : currentTopic.mathsChapter ? (
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div
                          style={{
                            padding: '11px 12px',
                            borderRadius: 15,
                            background: 'var(--surface-tint)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: 12.5,
                            color: 'var(--ink-secondary)',
                            lineHeight: 1.45,
                          }}
                        >
                          <strong style={{ color: 'var(--ink-primary)' }}>Paper Pre-Flight:</strong>{' '}
                          Practice at least <strong>10 sample-paper variations</strong> of this
                          chapter on physical paper before taking the AI board stress-test.
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {currentTopic.mathsChapter.keyArchetypes.slice(0, 3).map((arch, idx) => (
                            <span
                              key={idx}
                              className="tag-chip is-branch"
                              style={{ whiteSpace: 'normal', lineHeight: 1.3 }}
                            >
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
                            border: `1.5px solid ${
                              mathsPreFlightDone ? 'var(--accent)' : 'var(--border-subtle)'
                            }`,
                            background: mathsPreFlightDone
                              ? 'var(--surface-pill)'
                              : 'var(--screen-bg)',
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
                            <div
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: 'var(--ink-muted)',
                                textTransform: 'uppercase',
                              }}
                            >
                              Written Board Answers
                            </div>
                            <div
                              className="font-display tabular-nums"
                              style={{ fontSize: 19, fontWeight: 700, color: 'var(--accent)' }}
                            >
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
                        <div
                          style={{
                            padding: '11px 12px',
                            borderRadius: 15,
                            background: 'var(--surface-tint)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: 13,
                            color: 'var(--ink-primary)',
                            lineHeight: 1.5,
                            fontWeight: 500,
                          }}
                        >
                          {
                            currentTopic.writingItem.samplePrompts[
                              writingPromptIdx % currentTopic.writingItem.samplePrompts.length
                            ]
                          }
                        </div>
                      </div>
                    ) : currentTopic.grammarItem ? (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '11px 12px',
                          borderRadius: 15,
                          background: 'var(--surface-tint)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: 13,
                          color: 'var(--ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong style={{ color: 'var(--ink-primary)' }}>Rule Focus:</strong>{' '}
                        {currentTopic.grammarItem.ruleFocus}
                      </div>
                    ) : (
                      <div style={{ marginTop: 11, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                          {currentTopic.itUnit
                            ? currentTopic.itUnit.highYieldTopics.join(' · ')
                            : currentTopic.summary}
                        </p>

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
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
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
                    className="cta-btn is-hard-disabled"
                    disabled={Boolean(
                      currentTopic.mathsChapter && !isReCheckDrill && !mathsPreFlightDone
                    )}
                    onClick={(e) => {
                      spawnRipple(e);
                      setTimerRunning(false);
                      setWizardStep(2);
                      audioEngine.playRatchetTick(0.85, 0.15, soundOn);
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
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <h2
                      className="font-display"
                      style={{
                        fontSize: 23,
                        fontWeight: 600,
                        lineHeight: 1.18,
                        color: 'var(--ink-primary)',
                      }}
                    >
                      Run the CBSE Board Examiner
                    </h2>
                    <p
                      style={{
                        marginTop: 8,
                        fontSize: 13.5,
                        color: 'var(--ink-secondary)',
                        lineHeight: 1.5,
                      }}
                    >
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
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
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
                      audioEngine.playRatchetTick(0.85, 0.15, soundOn);
                    }}
                  >
                    I Have the Result JSON →
                  </button>
                </div>
              )}

              {/* STEP 3: LOCK IN RESULT JSON */}
              {wizardStep === 3 && (
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <h2
                        className="font-display"
                        style={{ fontSize: 21, fontWeight: 600, color: 'var(--ink-primary)' }}
                      >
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
                      placeholder={
                        'Paste the ```json { "schema": "academia.result.v1", ... } ``` block from Gemini or ChatGPT...'
                      }
                      rows={7}
                      className="font-mono"
                      style={{
                        width: '100%',
                        padding: 12,
                        borderRadius: 16,
                        border: `1.5px solid ${
                          jsonError ? 'var(--weak-ink)' : 'var(--border-subtle)'
                        }`,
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
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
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

                    <h2
                      className="font-display"
                      style={{ fontSize: 22, fontWeight: 600, marginTop: 8, lineHeight: 1.18 }}
                    >
                      {currentTopic.title}
                    </h2>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 9,
                        marginTop: 14,
                      }}
                    >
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

                    <p
                      style={{
                        marginTop: 12,
                        padding: '10px 12px',
                        borderRadius: 14,
                        background: 'var(--surface-tint)',
                        fontSize: 12.5,
                        lineHeight: 1.48,
                        color: 'var(--ink-secondary)',
                      }}
                    >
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
                      resetFocusRolls(subjectTheme);
                      setWizardStep(0);
                      launchKineticSpin(1, 0.25, true);
                    }}
                  >
                    Start Fresh Roll (1/3)
                  </button>
                </div>
              )}
            </article>
          )}
        </div>
      </section>

      {/* Persisted 3-Slot Roll Tray (Pick 1 of 3 + Reset) */}
      {wizardStep === 0 && rollsUsed > 0 && (
        <section className="roll-tray" aria-label="Rolled topics selector">
          <div className="roll-tray-head">
            <div className={`roll-tray-status ${rollsLocked ? 'is-locked' : ''}`}>
              <span className="roll-count-pill">
                {rollsLocked && (
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                )}
                <span>
                  {rollsUsed}/{MAX_ROLLS}
                </span>
              </span>
              <span>
                {rollsLocked
                  ? 'Locked · pick 1 target to start M100'
                  : `${MAX_ROLLS - rollsUsed} roll${MAX_ROLLS - rollsUsed === 1 ? '' : 's'} left · tap to switch`}
              </span>
            </div>

            <button
              type="button"
              className="roll-reset-btn"
              disabled={isSpinning}
              onClick={handleResetRolls}
              title="Reset rolled picks back to 0/3"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Reset</span>
            </button>
          </div>

          <div className="roll-tray-grid" role="radiogroup" aria-label="Choose 1 of 3 rolled topics">
            {[0, 1, 2].map((slotIdx) => {
              const slotTopic = rolledTopics[slotIdx];
              const isSelected = Boolean(slotTopic && currentTopic?.id === slotTopic.id);

              if (!slotTopic) {
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    className="roll-slot is-empty"
                    disabled={isSpinning || rollsLocked}
                    onClick={() => launchKineticSpin(1, 0.2)}
                    title={`Roll pick ${slotIdx + 1} of ${MAX_ROLLS}`}
                  >
                    <span className="roll-slot-empty-label">+ Roll {slotIdx + 1}</span>
                  </button>
                );
              }

              return (
                <button
                  key={slotTopic.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSpinning}
                  className={`roll-slot is-filled ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelectRolledSlot(slotTopic)}
                  title={`Select: ${slotTopic.title}`}
                >
                  <div className="roll-slot-top">
                    <span className="roll-slot-num">{slotIdx + 1}</span>
                    <span className="roll-slot-branch">{slotTopic.branch}</span>
                  </div>
                  <span className="roll-slot-title">{slotTopic.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Action Dock (Only visible on Roller mode, Step 0) */}
      {wizardStep === 0 && (
        <footer className="bottom-dock">
          <div className="cta-row">
            {isSpinning ? (
              <button type="button" className="cta-btn" disabled>
                <span ref={ctaProgressRef} className="cta-progress" aria-hidden="true" />
                <span ref={ctaIconRef} className="cta-icon" aria-hidden="true">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                    <path d="M16 16h5v5" />
                  </svg>
                </span>
                <span className="cta-label-text">Rolling...</span>
              </button>
            ) : !currentTopic ? (
              <button
                type="button"
                className="cta-btn"
                onClick={(e) => {
                  spawnRipple(e);
                  launchKineticSpin(1, 0.25);
                }}
              >
                <span className="cta-icon" aria-hidden="true">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                    <path d="m18 2 4 4-4 4" />
                    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                    <path d="m18 14 4 4-4 4" />
                  </svg>
                </span>
                <span className="cta-label-text">
                  {subjectMeta.rollLabel} (1/{MAX_ROLLS})
                </span>
              </button>
            ) : (
              <>
                {!rollsLocked && (
                  <button
                    type="button"
                    className="cta-ghost-btn"
                    onClick={(e) => {
                      spawnRipple(e);
                      launchKineticSpin(1, 0.25);
                    }}
                    title={`Roll pick ${rollsUsed + 1} of ${MAX_ROLLS}`}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                      <path d="M16 16h5v5" />
                    </svg>
                    <span>
                      Roll {rollsUsed + 1}/{MAX_ROLLS}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="cta-btn"
                  onClick={(e) => {
                    spawnRipple(e);
                    startDrillWizard();
                  }}
                >
                  <span className="cta-label-text">Start M100 Drill →</span>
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
          selectRolledTopic(subjectTheme, topic.id);
          setWizardStep(0);
          setIsReCheckDrill(getDisplayStatus(topic.id) === 'recheck');
          triggerCardRevealPulse();
          audioEngine.playMagneticLockChime(soundOn);
        }}
      />
    </div>
  );
}

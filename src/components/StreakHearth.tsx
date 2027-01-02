import { useCallback, useEffect, useRef, useState } from 'react';
import academyLogo from '../assets/academy-logo.png';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { StreakIgnitionEvent } from '../types/academia';
import { audioEngine } from '../utils/audioSynth';

interface StreakHearthProps {
  mode: 'tab' | 'overlay';
  ignitionEvent?: StreakIgnitionEvent | null;
  onDismissOverlay?: () => void;
  onGoToFocus?: () => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const FW = 300;
const FH = 224;
const CX = FW / 2;
const BASE_Y = 188;

interface Pebble {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  alpha: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  maxR: number;
  age: number;
  life: number;
  color: string;
}

interface FloatingEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  life: number;
  decay: number;
  color: string;
}

interface FlameAnimState {
  mode: 'dormant' | 'sequence' | 'lit';
  seqStart: number;
  litStart: number;
  pebbles: Pebble[];
  puffs: Puff[];
  embers: FloatingEmber[];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
function easeInCubic(t: number): number {
  return t * t * t;
}
function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function makeDefaultPebbles(): Pebble[] {
  return [
    { x: CX - 24, y: BASE_Y + 2, rx: 14, ry: 5.5, vx: 0, vy: 0, rot: 0, vr: 0, alpha: 1 },
    { x: CX + 22, y: BASE_Y + 6, rx: 9.5, ry: 4.0, vx: 0, vy: 0, rot: 0, vr: 0, alpha: 1 },
  ];
}

function weekdayForOffset(offsetDays: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return WEEKDAYS[d.getDay()];
}

export function StreakHearth({
  mode,
  ignitionEvent,
  onDismissOverlay,
  onGoToFocus,
}: StreakHearthProps) {
  const { state, todayStreakLit, toggleSound } = useAcademiaStore();
  const soundOn = state.preferences.soundOn;

  const initialLit = mode === 'overlay' ? false : todayStreakLit;
  const initialDay =
    mode === 'overlay' && ignitionEvent ? ignitionEvent.fromDay : state.streak.current;

  const [isAnimating, setIsAnimating] = useState(false);
  const [animLit, setAnimLit] = useState(initialLit);
  const [showSubtitle, setShowSubtitle] = useState(initialLit);
  const [showGoal, setShowGoal] = useState(initialLit);
  const [isShaking, setIsShaking] = useState(false);
  const [squashPopKey, setSquashPopKey] = useState(0);
  const [animDay, setAnimDay] = useState(initialDay);
  const [chainDay, setChainDay] = useState(initialDay);
  const [chainLit, setChainLit] = useState(initialLit);
  const [sparkingLinkDay, setSparkingLinkDay] = useState<number | null>(null);
  const [newlyLitDay, setNewlyLitDay] = useState<number | null>(null);
  const [isPreviewOverride, setIsPreviewOverride] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const soundOnRef = useRef(soundOn);
  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const animRef = useRef<FlameAnimState>({
    mode: initialLit ? 'lit' : 'dormant',
    seqStart: 0,
    litStart: 0,
    pebbles: initialLit ? [] : makeDefaultPebbles(),
    puffs: [],
    embers: [],
  });

  // Sync canvas actor mode when store changes in idle tab mode
  useEffect(() => {
    if (mode !== 'tab' || isAnimating || isPreviewOverride) return;
    if (todayStreakLit) {
      animRef.current.mode = 'lit';
      animRef.current.pebbles = [];
    } else {
      animRef.current.mode = 'dormant';
      animRef.current.pebbles = makeDefaultPebbles();
    }
  }, [mode, isAnimating, isPreviewOverride, todayStreakLit]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const after = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const launchImpactParticles = useCallback(() => {
    // Blast the 2 grey pebbles outward left & right with spin
    animRef.current.pebbles = [
      { x: CX - 22, y: BASE_Y, rx: 14, ry: 5.5, vx: -175, vy: -195, rot: -0.2, vr: -6.5, alpha: 1 },
      { x: CX + 20, y: BASE_Y + 4, rx: 9.5, ry: 4.0, vx: 185, vy: -145, rot: 0.3, vr: 7.4, alpha: 1 },
    ];

    // Billowing stylized orange fire-cloud puffs rolling out along left & right base
    const puffSpecs = [
      { x: CX - 34, y: BASE_Y - 6, vx: -115, vy: -12, r: 22, delay: 0 },
      { x: CX - 48, y: BASE_Y - 2, vx: -185, vy: -8, r: 17, delay: 0 },
      { x: CX - 24, y: BASE_Y - 14, vx: -85, vy: -26, r: 15, delay: 0 },
      { x: CX - 56, y: BASE_Y + 2, vx: -230, vy: -4, r: 11, delay: 0.03 },
      { x: CX - 64, y: BASE_Y - 6, vx: -270, vy: -10, r: 8, delay: 0.06 },
      { x: CX + 34, y: BASE_Y - 6, vx: 118, vy: -14, r: 23, delay: 0 },
      { x: CX + 50, y: BASE_Y - 2, vx: 190, vy: -8, r: 17, delay: 0 },
      { x: CX + 24, y: BASE_Y - 16, vx: 88, vy: -28, r: 14, delay: 0 },
      { x: CX + 58, y: BASE_Y + 1, vx: 238, vy: -5, r: 11, delay: 0.03 },
      { x: CX + 66, y: BASE_Y - 8, vx: 278, vy: -12, r: 8.5, delay: 0.06 },
      { x: CX + 44, y: BASE_Y - 38, vx: 95, vy: -78, r: 10, delay: 0.02 },
      { x: CX - 42, y: BASE_Y - 34, vx: -88, vy: -70, r: 8, delay: 0.02 },
    ];

    animRef.current.puffs = puffSpecs.map((s) => ({
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
      r: s.r,
      maxR: s.r,
      age: -s.delay,
      life: 0.52 + Math.random() * 0.24,
      color: Math.random() > 0.22 ? '#ff6914' : '#ff8c1a',
    }));
  }, []);

  // Full 5-beat meteor-slam choreography from updated streak.html
  const playFullStreakSequence = useCallback(
    (fromDay: number, toDay: number, restoreAfterPreview = false) => {
      clearTimers();
      setIsAnimating(true);
      setIsPreviewOverride(true);
      setAnimLit(false);
      setShowSubtitle(false);
      setShowGoal(false);
      setIsShaking(false);
      setSparkingLinkDay(null);
      setNewlyLitDay(null);
      setAnimDay(fromDay);
      setChainDay(fromDay);
      setChainLit(false);

      animRef.current.pebbles = makeDefaultPebbles();
      animRef.current.puffs = [];
      animRef.current.embers = [];

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        animRef.current.mode = 'lit';
        animRef.current.pebbles = [];
        setAnimDay(toDay);
        setChainDay(toDay);
        setAnimLit(true);
        setChainLit(true);
        setShowSubtitle(true);
        setShowGoal(true);
        audioEngine.playSlamImpact(toDay, soundOnRef.current);
        after(() => {
          setIsAnimating(false);
          if (restoreAfterPreview) {
            after(() => setIsPreviewOverride(false), 1600);
          }
        }, 350);
        return;
      }

      // Launch canvas sequence
      animRef.current.mode = 'sequence';
      animRef.current.seqStart = performance.now();
      audioEngine.playSpiralCharge(soundOnRef.current);

      // IMPACT BEAT (960ms): Comet slams pebbles -> pebbles fly -> fire-cloud puffs -> grey pops into orange!
      after(() => {
        launchImpactParticles();
        audioEngine.playSlamImpact(toDay, soundOnRef.current);
        setAnimLit(true);
        setAnimDay(toDay);
        setSquashPopKey((k) => k + 1);
        setIsShaking(true);
      }, 960);

      // SUBTITLE REVEAL (1460ms): "Day Streak" fades up cleanly
      after(() => {
        setIsShaking(false);
        setShowSubtitle(true);
      }, 1460);

      // STAGE LIFT & 7-DAY CHAIN APPEAR (1880ms)
      after(() => {
        setShowGoal(true);
      }, 1880);

      // MOLTEN SPARK ZIPS ACROSS BRIDGE & IGNITES TODAY'S DAY CIRCLE (2220ms)
      after(() => {
        setSparkingLinkDay(toDay - 1);
        after(() => {
          setSparkingLinkDay(null);
          setChainDay(toDay);
          setChainLit(true);
          setNewlyLitDay(toDay);
          audioEngine.playGoalBarPop(soundOnRef.current);
        }, 240);
      }, 2220);

      // SETTLE & ENABLE NEXT INTERACTION (2820ms)
      after(() => {
        setIsAnimating(false);
        if (restoreAfterPreview) {
          after(() => {
            setIsPreviewOverride(false);
            setNewlyLitDay(null);
          }, 1800);
        }
      }, 2820);
    },
    [clearTimers, after, launchImpactParticles]
  );

  // Auto-play full meteor-slam sequence in celebration overlay mode
  useEffect(() => {
    if (mode === 'overlay' && ignitionEvent) {
      const id = window.setTimeout(() => {
        playFullStreakSequence(ignitionEvent.fromDay, ignitionEvent.toDay, false);
      }, 90);
      return () => window.clearTimeout(id);
    }
  }, [mode, ignitionEvent, playFullStreakSequence]);

  // High-DPI 60FPS Character-Animation Flame Canvas Loop (verbatim from updated streak.html)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fctx = canvas.getContext('2d');
    if (!fctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FW * dpr;
    canvas.height = FH * dpr;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastFrameTime = performance.now();
    let rafId = 0;

    const spawnFloatingEmber = () => {
      animRef.current.embers.push({
        x: CX + (Math.random() - 0.5) * 44,
        y: BASE_Y - 96 - Math.random() * 24,
        vx: (Math.random() - 0.5) * 16,
        vy: -(34 + Math.random() * 34),
        r: 1.6 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        life: 1,
        decay: 0.45 + Math.random() * 0.35,
        color: Math.random() > 0.42 ? '#ffdb24' : '#ff7b1c',
      });
    };

    const drawPebble = (p: Pebble) => {
      if (p.alpha <= 0.01) return;
      fctx.save();
      fctx.globalAlpha = p.alpha;
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);

      fctx.fillStyle = '#4e4e4e';
      fctx.beginPath();
      fctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      fctx.fill();

      fctx.fillStyle = '#7c7c7c';
      fctx.beginPath();
      fctx.ellipse(-p.rx * 0.16, -p.ry * 0.28, p.rx * 0.55, p.ry * 0.42, -0.1, 0, Math.PI * 2);
      fctx.fill();

      fctx.restore();
    };

    const drawDormantDrop = (x: number, y: number, scale: number, alpha: number, t: number) => {
      if (scale <= 0.01 || alpha <= 0.01) return;
      const bob = Math.sin(t * 2.4) * 2.5;
      fctx.save();
      fctx.globalAlpha = alpha;
      fctx.translate(x, y + bob);
      fctx.scale(scale, scale);

      fctx.fillStyle = '#5c5c5c';
      fctx.beginPath();
      fctx.moveTo(0, -34);
      fctx.bezierCurveTo(18, -14, 24, 4, 22, 16);
      fctx.bezierCurveTo(20, 29, 10, 35, 0, 35);
      fctx.bezierCurveTo(-10, 35, -20, 29, -22, 16);
      fctx.bezierCurveTo(-24, 4, -18, -14, 0, -34);
      fctx.closePath();
      fctx.fill();

      fctx.fillStyle = '#858585';
      fctx.beginPath();
      fctx.moveTo(0, -15);
      fctx.bezierCurveTo(10, -2, 13, 9, 12, 17);
      fctx.bezierCurveTo(11, 25, 6, 28, 0, 28);
      fctx.bezierCurveTo(-6, 28, -11, 25, -12, 17);
      fctx.bezierCurveTo(-13, 9, -10, -2, 0, -15);
      fctx.closePath();
      fctx.fill();

      fctx.restore();
    };

    const drawSparkPetal = (x: number, y: number, angle: number, size: number, color: string) => {
      fctx.save();
      fctx.translate(x, y);
      fctx.rotate(angle);
      fctx.fillStyle = color;
      fctx.beginPath();
      fctx.moveTo(size * 1.15, 0);
      fctx.bezierCurveTo(size * 0.45, -size * 0.72, -size * 0.75, -size * 0.56, -size * 0.9, 0);
      fctx.bezierCurveTo(-size * 0.75, size * 0.56, size * 0.45, size * 0.72, size * 1.15, 0);
      fctx.closePath();
      fctx.fill();
      fctx.restore();
    };

    const drawSpinningFireball = (
      x: number,
      y: number,
      radius: number,
      angle: number,
      pulse: number
    ) => {
      fctx.save();
      fctx.translate(x, y);
      fctx.scale(pulse, pulse);
      fctx.rotate(angle);

      fctx.fillStyle = '#ff6914';
      fctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r = radius * (1 + 0.055 * Math.sin(a * 3) + 0.03 * Math.cos(a * 2));
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) fctx.moveTo(px, py);
        else fctx.lineTo(px, py);
      }
      fctx.closePath();
      fctx.fill();

      fctx.fillStyle = '#ffbc14';
      for (let k = 0; k < 2; k++) {
        fctx.save();
        fctx.rotate(k * Math.PI);
        fctx.beginPath();
        fctx.ellipse(0, -radius * 0.34, radius * 0.52, radius * 0.24, 0.22, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }

      fctx.fillStyle = '#ffea24';
      fctx.beginPath();
      fctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
      fctx.fill();

      fctx.restore();
    };

    const drawMeteorComet = (x: number, y: number, scaleX: number, scaleY: number) => {
      fctx.save();
      fctx.translate(x, y);
      fctx.scale(scaleX, scaleY);

      fctx.fillStyle = '#ff6914';
      fctx.beginPath();
      fctx.moveTo(0, -76);
      fctx.bezierCurveTo(18, -32, 32, 4, 29, 26);
      fctx.bezierCurveTo(26, 44, 14, 52, 0, 52);
      fctx.bezierCurveTo(-14, 52, -26, 44, -29, 26);
      fctx.bezierCurveTo(-32, 4, -18, -32, 0, -76);
      fctx.closePath();
      fctx.fill();

      fctx.fillStyle = '#ffb812';
      fctx.beginPath();
      fctx.moveTo(4, -34);
      fctx.bezierCurveTo(14, -4, 19, 18, 16, 32);
      fctx.bezierCurveTo(13, 44, 6, 48, 0, 48);
      fctx.bezierCurveTo(-9, 48, -16, 40, -16, 26);
      fctx.bezierCurveTo(-16, 12, -8, -12, 4, -34);
      fctx.closePath();
      fctx.fill();

      fctx.fillStyle = '#ffeb24';
      fctx.beginPath();
      fctx.moveTo(0, 0);
      fctx.bezierCurveTo(8, 16, 9, 32, 6, 40);
      fctx.bezierCurveTo(4, 45, -4, 45, -6, 40);
      fctx.bezierCurveTo(-9, 32, -8, 16, 0, 0);
      fctx.closePath();
      fctx.fill();

      fctx.restore();
    };

    const drawImpactCloud = (x: number, y: number, progress: number) => {
      const squashX = 1.28 - progress * 0.22;
      const squashY = 0.72 + progress * 0.28;
      fctx.save();
      fctx.translate(x, y);
      fctx.scale(squashX, squashY);

      fctx.fillStyle = '#ff6914';
      const blobs = [
        { bx: 0, by: -26, r: 44 },
        { bx: -34, by: -28, r: 29 },
        { bx: 34, by: -26, r: 30 },
        { bx: -18, by: -48, r: 26 },
        { bx: 18, by: -44, r: 24 },
        { bx: -48, by: -14, r: 19 },
        { bx: 48, by: -12, r: 20 },
      ];
      fctx.beginPath();
      for (const b of blobs) {
        fctx.moveTo(b.bx + b.r, b.by);
        fctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
      }
      fctx.fill();

      fctx.fillStyle = '#ffb40e';
      fctx.beginPath();
      fctx.moveTo(0, -10);
      fctx.bezierCurveTo(-24, -10, -34, -24, -28, -42);
      fctx.bezierCurveTo(-18, -32, -10, -34, -4, -52);
      fctx.bezierCurveTo(6, -34, 16, -32, 28, -44);
      fctx.bezierCurveTo(34, -24, 24, -10, 0, -10);
      fctx.closePath();
      fctx.fill();

      fctx.fillStyle = '#ffeb24';
      fctx.beginPath();
      fctx.ellipse(0, -24, 16, 12, 0, 0, Math.PI * 2);
      fctx.fill();

      fctx.restore();
    };

    const drawLivingFlame = (x: number, y: number, scaleX: number, scaleY: number, t: number) => {
      const S = 56;
      const wTipX = Math.sin(t * 3.1) * 0.12 + Math.sin(t * 5.3) * 0.035;
      const wTipY = Math.cos(t * 4.0) * 0.055;
      const wSecX = Math.sin(t * 3.5 - 1.0) * 0.085;
      const wSecY = Math.sin(t * 4.7 - 0.6) * 0.06;
      const wBelly = Math.sin(t * 2.5) * 0.028;

      const mTipX = Math.sin(t * 3.3 - 0.5) * 0.1;
      const mTipY = Math.cos(t * 4.4 - 0.5) * 0.055;
      const mSecX = Math.sin(t * 3.9 - 1.4) * 0.075;
      const mSecY = Math.sin(t * 5.0 - 1.0) * 0.055;

      const iTipX = Math.sin(t * 3.8 - 1.0) * 0.07;
      const iTipY = Math.cos(t * 5.2 - 0.8) * 0.045;

      fctx.save();
      fctx.translate(x, y);
      fctx.scale(scaleX, scaleY);

      // LAYER 1: Outer Vivid Tangerine Flame (#ff6914)
      fctx.fillStyle = '#ff6914';
      fctx.beginPath();
      fctx.moveTo(0, 0);
      fctx.bezierCurveTo(-0.58 * S, 0, (-0.98 - wBelly) * S, -0.24 * S, (-0.92 - wBelly) * S, -0.62 * S);
      fctx.bezierCurveTo(-0.85 * S, -1.16 * S, (-0.42 + wTipX * 0.6) * S, -1.66 * S, (-0.06 + wTipX) * S, (-2.08 + wTipY) * S);
      fctx.bezierCurveTo((0.15 + wTipX * 0.8) * S, -1.68 * S, (0.14 + wSecX * 0.3) * S, -1.34 * S, (0.28 + wSecX * 0.4) * S, (-1.18 + wSecY * 0.4) * S);
      fctx.bezierCurveTo((0.40 + wSecX * 0.5) * S, -1.25 * S, (0.50 + wSecX * 0.8) * S, -1.42 * S, (0.60 + wSecX) * S, (-1.56 + wSecY) * S);
      fctx.bezierCurveTo((0.86 + wSecX * 0.5) * S, -1.22 * S, (0.98 + wBelly) * S, -0.92 * S, (0.92 + wBelly) * S, -0.60 * S);
      fctx.bezierCurveTo((0.96 + wBelly) * S, -0.22 * S, 0.58 * S, 0, 0, 0);
      fctx.closePath();
      fctx.fill();

      // LAYER 2: Middle Rich Golden Flame (#ffb40e)
      fctx.fillStyle = '#ffb40e';
      fctx.beginPath();
      fctx.moveTo(0, -0.1 * S);
      fctx.bezierCurveTo(-0.42 * S, -0.1 * S, -0.68 * S, -0.32 * S, -0.62 * S, -0.62 * S);
      fctx.bezierCurveTo(-0.56 * S, -0.98 * S, (-0.3 + mTipX * 0.5) * S, -1.28 * S, (-0.12 + mTipX) * S, (-1.52 + mTipY) * S);
      fctx.bezierCurveTo((0.02 + mTipX * 0.6) * S, -1.28 * S, 0.06 * S, -1.04 * S, 0.16 * S, -0.95 * S);
      fctx.bezierCurveTo((0.28 + mSecX * 0.4) * S, -1.04 * S, (0.36 + mSecX * 0.7) * S, -1.16 * S, (0.44 + mSecX) * S, (-1.24 + mSecY) * S);
      fctx.bezierCurveTo((0.64 + mSecX * 0.4) * S, -0.96 * S, 0.68 * S, -0.76 * S, 0.62 * S, -0.58 * S);
      fctx.bezierCurveTo(0.66 * S, -0.3 * S, 0.42 * S, -0.1 * S, 0, -0.1 * S);
      fctx.closePath();
      fctx.fill();

      // LAYER 3: Inner Bright Lemon-Yellow Core (#ffeb24)
      fctx.fillStyle = '#ffeb24';
      fctx.beginPath();
      fctx.moveTo(0, -0.18 * S);
      fctx.bezierCurveTo(-0.24 * S, -0.18 * S, -0.38 * S, -0.34 * S, -0.34 * S, -0.54 * S);
      fctx.bezierCurveTo(-0.3 * S, -0.74 * S, (-0.18 + iTipX * 0.5) * S, -0.84 * S, (-0.08 + iTipX) * S, (-0.94 + iTipY) * S);
      fctx.bezierCurveTo((0.01 + iTipX * 0.5) * S, -0.8 * S, 0.04 * S, -0.7 * S, 0.1 * S, -0.66 * S);
      fctx.bezierCurveTo(0.18 * S, -0.72 * S, (0.24 - iTipX * 0.4) * S, -0.78 * S, (0.28 - iTipX * 0.5) * S, (-0.82 - iTipY * 0.5) * S);
      fctx.bezierCurveTo(0.38 * S, -0.64 * S, 0.38 * S, -0.44 * S, 0.34 * S, -0.44 * S);
      fctx.bezierCurveTo(0.36 * S, -0.28 * S, 0.24 * S, -0.18 * S, 0, -0.18 * S);
      fctx.closePath();
      fctx.fill();

      fctx.restore();
    };

    const renderFlameFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      const t = reducedMotion ? 0.5 : now * 0.001;
      const anim = animRef.current;

      fctx.clearRect(0, 0, FW, FH);

      // Update & draw pebbles
      for (const p of anim.pebbles) {
        if (anim.mode !== 'dormant' && (p.vx !== 0 || p.vy !== 0)) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 640 * dt;
          p.rot += p.vr * dt;
          p.alpha = Math.max(0, p.alpha - dt * 2.1);
        }
        drawPebble(p);
      }

      // Update & draw billowing orange fire-cloud puffs
      for (let i = anim.puffs.length - 1; i >= 0; i--) {
        const pf = anim.puffs[i];
        pf.age += dt;
        if (pf.age < 0) continue;
        const prog = pf.age / pf.life;
        if (prog >= 1) {
          anim.puffs.splice(i, 1);
          continue;
        }
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.vx *= Math.pow(0.04, dt);
        pf.vy *= Math.pow(0.12, dt);
        const curR = pf.maxR * (1 - easeInCubic(prog));
        if (curR > 0.5) {
          fctx.fillStyle = pf.color;
          fctx.beginPath();
          fctx.arc(pf.x, pf.y, curR, 0, Math.PI * 2);
          fctx.fill();
        }
      }

      // Main flame actor
      if (anim.mode === 'dormant') {
        drawDormantDrop(CX, BASE_Y - 56, 1, 1, t);
      } else if (anim.mode === 'sequence') {
        const elapsed = now - anim.seqStart;

        if (elapsed < 420) {
          // BEAT 1 (0 - 420ms): Grey teardrop shrinks away as 2 golden sparks spiral UP
          const p = clamp01(elapsed / 420);
          const dropFade = 1 - clamp01(elapsed / 190);
          drawDormantDrop(CX, BASE_Y - 56, 0.55 + 0.45 * dropFade, dropFade, t);

          const rise = easeInOutQuad(p);
          const centerY = BASE_Y - 56 - rise * 90;
          const orbitRadiusX = Math.sin(p * Math.PI) * 34 + (1 - p) * 14;
          const orbitRadiusY = Math.sin(p * Math.PI) * 14;
          const angle = p * Math.PI * 2.65;
          const petalSize = 5 + easeOutCubic(p) * 10;

          for (let k = 0; k < 2; k++) {
            const a = angle + k * Math.PI;
            const sx = CX + Math.cos(a) * orbitRadiusX;
            const sy = centerY + Math.sin(a) * orbitRadiusY;
            const tangent = Math.atan2(
              Math.cos(a) * orbitRadiusY - 26,
              -Math.sin(a) * orbitRadiusX
            );
            drawSparkPetal(sx, sy, tangent, petalSize, k === 0 ? '#ffa914' : '#ff8c12');
          }
        } else if (elapsed < 820) {
          // BEAT 2 (420 - 820ms): Spinning molten orange fireball charging at top apex
          const p = clamp01((elapsed - 420) / 400);
          const spinAngle = p * p * Math.PI * 5.2;
          const pulse =
            0.72 + easeOutBack(Math.min(1, p * 1.4)) * 0.34 + Math.sin(p * Math.PI * 4) * 0.04;
          const apexY = BASE_Y - 146 - Math.sin(p * Math.PI) * 8;
          drawSpinningFireball(CX, apexY, 24, spinAngle, pulse);
        } else if (elapsed < 960) {
          // BEAT 3 (820 - 960ms): Stretched blazing comet SLAMS straight down onto pebbles
          const p = clamp01((elapsed - 820) / 140);
          const drop = easeInCubic(p);
          const cy = BASE_Y - 146 + drop * 96;
          const stretchX = 0.85 - drop * 0.16;
          const stretchY = 0.92 + drop * 0.56;
          drawMeteorComet(CX, cy, stretchX, stretchY);
        } else if (elapsed < 1075) {
          // BEAT 4 (960 - 1075ms): IMPACT SQUASH FIRE-CLOUD
          const p = clamp01((elapsed - 960) / 115);
          drawImpactCloud(CX, BASE_Y + 4, p);
        } else if (elapsed < 1520) {
          // BEAT 5 (1075 - 1520ms): Juicy elastic rebound directly into living flame
          const p = clamp01((elapsed - 1075) / 445);
          const damp = Math.exp(-p * 5.2);
          const osc = Math.cos(p * Math.PI * 2.5);
          const sx = 1 - 0.14 * damp * osc + 0.18 * Math.max(0, 1 - p * 4);
          const sy = 1 + 0.22 * damp * osc - 0.16 * Math.max(0, 1 - p * 4);
          drawLivingFlame(CX, BASE_Y + 4, sx, sy, t);
        } else {
          anim.mode = 'lit';
          anim.litStart = now;
          drawLivingFlame(CX, BASE_Y + 4, 1, 1, t);
        }
      } else {
        drawLivingFlame(CX, BASE_Y + 4, 1, 1, t);
      }

      // Delicate floating golden sparks rising from the lit flame tips
      if (
        !reducedMotion &&
        (anim.mode === 'lit' || (anim.mode === 'sequence' && now - anim.seqStart > 1250))
      ) {
        if (Math.random() < 0.065 && anim.embers.length < 14) {
          spawnFloatingEmber();
        }
      }

      for (let i = anim.embers.length - 1; i >= 0; i--) {
        const e = anim.embers[i];
        e.phase += dt * 4.5;
        e.x += (e.vx + Math.sin(e.phase) * 14) * dt;
        e.y += e.vy * dt;
        e.life -= e.decay * dt;
        if (e.life <= 0 || e.y < 4) {
          anim.embers.splice(i, 1);
          continue;
        }
        fctx.save();
        fctx.globalAlpha = Math.max(0, Math.min(1, e.life * 1.4));
        fctx.fillStyle = e.color;
        fctx.beginPath();
        fctx.arc(e.x, e.y, e.r * (0.4 + 0.6 * e.life), 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }

      rafId = requestAnimationFrame(renderFlameFrame);
    };

    rafId = requestAnimationFrame(renderFlameFrame);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [clearTimers]);

  // Derive live store values when in idle tab mode; use choreographed state during animation/overlay
  const useLiveStore = mode === 'tab' && !isAnimating && !isPreviewOverride;
  const effectiveLit = useLiveStore ? todayStreakLit : animLit;
  const effectiveShowSubtitle = useLiveStore ? todayStreakLit : showSubtitle;
  const effectiveShowGoal = useLiveStore ? todayStreakLit : showGoal;
  const effectiveDay = useLiveStore ? state.streak.current : animDay;
  const effectiveChainDay = useLiveStore ? state.streak.current : chainDay;
  const effectiveChainLit = useLiveStore ? todayStreakLit : chainLit;

  // Compute 7-day cycle chain nodes
  const activeDay = effectiveChainLit ? Math.max(1, effectiveChainDay) : effectiveChainDay + 1;
  const cycleStart = Math.floor((activeDay - 1) / 7) * 7 + 1;
  const chainNodes = Array.from({ length: 7 }, (_, i) => {
    const dayNum = cycleStart + i;
    const isDone = effectiveChainLit ? dayNum <= activeDay : dayNum < activeDay;
    const isArmed = !effectiveChainLit && dayNum === activeDay;
    const isMilestone = i === 6;
    const weekday = weekdayForOffset(dayNum - activeDay);
    return { dayNum, isDone, isArmed, isMilestone, weekday };
  });

  const handlePreviewIgnition = () => {
    if (isAnimating) return;
    const base = Math.max(0, state.streak.current);
    const previewFrom = todayStreakLit && base > 0 ? base - 1 : base;
    const previewTo = previewFrom + 1;
    playFullStreakSequence(previewFrom, previewTo, true);
  };

  const rootClasses = [
    'hearth-root',
    mode === 'overlay' ? 'hearth-overlay' : '',
    effectiveLit ? 'is-lit' : '',
    effectiveShowSubtitle ? 'show-subtitle' : '',
    effectiveShowGoal ? 'show-goal' : '',
    isAnimating ? 'is-animating' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClasses}>
      <div className="streak-ambient-glow" aria-hidden="true" />

      {/* Minimal Top Bar */}
      <div className="hearth-top-bar">
        <span className="streak-brand-tag">
          <img
            src={academyLogo}
            alt=""
            width={18}
            height={18}
            className="streak-brand-logo"
            aria-hidden="true"
          />
          <span>{mode === 'overlay' ? 'Academy · Streak Ignited' : 'Academy'}</span>
        </span>

        <button
          type="button"
          className="hearth-icon-btn"
          aria-pressed={soundOn}
          aria-label="Toggle sound"
          title={soundOn ? 'Sound on' : 'Sound muted'}
          onClick={() => {
            const next = !soundOn;
            toggleSound();
            if (next) audioEngine.playGoalBarPop(true);
          }}
        >
          {soundOn ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          )}
        </button>
      </div>

      {/* Centerpiece Character-Animation Streak Stage */}
      <section className="streak-stage" aria-live="polite">
        <div className={`hero-rig ${isShaking ? 'is-shake' : ''}`}>
          <div
            className="flame-stage-wrap"
            title="Tap to preview ignition"
            onClick={() => {
              if (mode === 'tab' && !isAnimating) handlePreviewIgnition();
            }}
          >
            <canvas ref={canvasRef} className="flame-stage-canvas" aria-hidden="true" />
          </div>

          <div className="streak-number-wrap">
            <div
              key={squashPopKey}
              className={`streak-number ${squashPopKey > 0 && !useLiveStore ? 'is-squash-in' : ''}`}
            >
              {effectiveDay}
            </div>
            <span className="dormant-hint">
              {state.streak.current === 0
                ? 'Pass 1 drill to start Day 1'
                : `Pass 1 drill to ignite Day ${state.streak.current + 1}`}
            </span>
          </div>

          <div className="streak-subtitle">Day Streak</div>
        </div>

        {/* 7-Day Connected Ember Chain */}
        <div className="goal-section" aria-label="7-day streak chain">
          <div className="day-chain">
            {chainNodes.map((n, i) => {
              const next = chainNodes[i + 1];
              const linkLit = n.isDone && next && next.isDone;
              const linkSparking = sparkingLinkDay === n.dayNum;
              const isNewlyLit = newlyLitDay === n.dayNum;
              const cls = [
                'chain-node',
                n.isDone ? 'is-done' : '',
                n.isArmed ? 'is-armed' : '',
                !n.isDone && n.isMilestone ? 'is-milestone' : '',
                linkLit ? 'link-lit' : '',
                linkSparking ? 'link-sparking' : '',
                isNewlyLit ? 'is-newly-lit' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={n.dayNum} className={cls}>
                  <span className="chain-dot">
                    {n.isDone ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path className="chain-check-path" d="M20 6 9 17l-5-5" />
                      </svg>
                    ) : n.isMilestone && !n.isArmed ? (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 2.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.4l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 2.5Z" />
                      </svg>
                    ) : (
                      n.dayNum
                    )}
                  </span>
                  <span className="chain-label">{n.weekday}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Controls */}
      <footer
        className="hearth-bottom-dock"
        style={
          mode === 'tab'
            ? { paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }
            : { paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }
        }
      >
        {mode === 'overlay' ? (
          <button
            type="button"
            className="streak-action-btn"
            disabled={isAnimating}
            onClick={onDismissOverlay}
          >
            <span>{isAnimating ? 'Igniting Daily Streak...' : 'Continue to Score Card →'}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`streak-action-btn ${todayStreakLit ? 'is-ghost' : ''}`}
              disabled={isAnimating}
              onClick={onGoToFocus}
            >
              <span>
                {todayStreakLit
                  ? `Day ${state.streak.current} Lit · Roll Next Target`
                  : state.streak.current === 0
                    ? 'Complete 1 Drill to Start Day 1 →'
                    : `Complete 1 Drill to Ignite Day ${state.streak.current + 1} →`}
              </span>
            </button>

            <div className="dock-row">
              <span>
                Best streak: {state.streak.best} {state.streak.best === 1 ? 'day' : 'days'} · Total{' '}
                {state.streak.totalDays}d
              </span>
              <button
                type="button"
                className="replay-link"
                disabled={isAnimating}
                onClick={handlePreviewIgnition}
              >
                Preview Ignition
              </button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}

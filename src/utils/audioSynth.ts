// Web Audio Synthesizers preserved verbatim from index.html & new streak.html

const PENTATONIC = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

class AcademiaAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(soundOn: boolean): AudioContext | null {
    if (!soundOn || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.08 * (Math.random() * 2 - 1)) / 1.08;
        data[i] = last * 3.0;
      }
    }
    return this.ctx;
  }

  /** Soft rising sine wind-up before cylinder launch */
  playWindUp(soundOn: boolean): void {
    const ac = this.ensureContext(soundOn);
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Rising pentatonic kalimba ratchet tick on each card crossing */
  playRatchetTick(progress: number, speedNorm: number, soundOn: boolean): void {
    const ac = this.ensureContext(soundOn);
    if (!ac) return;
    const now = ac.currentTime;
    const idx = Math.min(
      PENTATONIC.length - 1,
      Math.max(0, Math.floor(progress * PENTATONIC.length))
    );
    const baseFreq = PENTATONIC[idx] * (0.97 + Math.random() * 0.05);

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = 'triangle';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.52, now + 0.036);
    overtone.frequency.setValueAtTime(baseFreq * 2.2, now);
    overtone.frequency.exponentialRampToValueAtTime(baseFreq * 1.1, now + 0.025);

    const peak = 0.032 + (1 - Math.min(1, speedNorm)) * 0.042;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.06);
    overtone.stop(now + 0.06);
  }

  /** Low tactile detent thump + lush major-9th harmonic bloom */
  playMagneticLockChime(soundOn: boolean): void {
    const ac = this.ensureContext(soundOn);
    if (!ac) return;
    const now = ac.currentTime;

    const thump = ac.createOscillator();
    const thumpGain = ac.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(128, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.095);
    thumpGain.gain.setValueAtTime(0.11, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpGain).connect(ac.destination);
    thump.start(now);
    thump.stop(now + 0.12);

    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const t0 = now + 0.015 + i * 0.034;
      osc.type = i < 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0008, t0);
      gain.gain.linearRampToValueAtTime(i < 3 ? 0.045 : 0.022, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.62);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + 0.66);
    });
  }

  /** Woodblock shuffle tick from index.html */
  playTick(stepIndex: number, totalSteps: number, soundOn: boolean): void {
    const ac = this.ensureContext(soundOn);
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const progress = stepIndex / Math.max(1, totalSteps);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + progress * 240, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.032);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** C5-E5-G5 warm soft reveal chord from index.html */
  playRevealChord(soundOn: boolean): void {
    const ac = this.ensureContext(soundOn);
    if (!ac) return;
    const now = ac.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.001, now + i * 0.035);
      gain.gain.linearRampToValueAtTime(0.055, now + i * 0.035 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.42);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.45);
    });
  }

  /** Rising twin-spark helix shimmer + fireball charge from new streak.html */
  playSpiralCharge(soundOn: boolean): void {
    const ctx = this.ensureContext(soundOn);
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Rising twin-spark pitch glide
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.44);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.78);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.84);

    // Soft airy whoosh before slam
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.setValueAtTime(1.5, now + 0.76);
    flt.frequency.setValueAtTime(1100, now + 0.76);
    flt.frequency.exponentialRampToValueAtTime(280, now + 0.96);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now + 0.76);
    ng.gain.linearRampToValueAtTime(0.16, now + 0.88);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    src.connect(flt).connect(ng).connect(ctx.destination);
    src.start(now + 0.76);
    src.stop(now + 1.0);
  }

  /** Juicy meteor impact slam + fiery burst chord from new streak.html */
  playSlamImpact(newStreak: number, soundOn: boolean): void {
    const ctx = this.ensureContext(soundOn);
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Punchy low impact thud
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.19);
    subG.gain.setValueAtTime(0.18, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.23);

    // Fire burst whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.setValueAtTime(0.9, now);
    flt.frequency.setValueAtTime(860, now);
    flt.frequency.exponentialRampToValueAtTime(240, now + 0.42);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.22, now + 0.03);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    src.connect(flt).connect(wg).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.48);

    // Uplifting celebratory marimba/bell triad
    const notes =
      newStreak % 7 === 0
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + 0.02 + idx * 0.045;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx % 2 === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.48);
    });
  }

  /** Crisp elastic pop when today's day circle ignites on the 7-day chain */
  playGoalBarPop(soundOn: boolean): void {
    const ctx = this.ensureContext(soundOn);
    if (!ctx) return;
    const now = ctx.currentTime;

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(420, now);
    o.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.18);

    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(1046.5, now + 0.06);
    bg.gain.setValueAtTime(0.001, now + 0.06);
    bg.gain.linearRampToValueAtTime(0.055, now + 0.075);
    bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    bell.connect(bg).connect(ctx.destination);
    bell.start(now + 0.06);
    bell.stop(now + 0.36);
  }
}

export const audioEngine = new AcademiaAudioEngine();

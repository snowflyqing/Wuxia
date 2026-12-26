import { SectConfig } from '../types';

/**
 * Procedural Web Audio wuxia SFX synthesizer (no background music or guzheng chimes).
 * Synthesizes crisp, short, non-vocal steel clashes, blade slices, percussive
 * palm/sword skill hits, and wooden telegraph taps.
 */
export class WuxiaAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.setupGraph(this.ctx);
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private setupGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.knee.setValueAtTime(16, ctx.currentTime);
    comp.ratio.setValueAtTime(4, ctx.currentTime);
    comp.attack.setValueAtTime(0.004, ctx.currentTime);
    comp.release.setValueAtTime(0.14, ctx.currentTime);
    comp.connect(master);

    const sfx = ctx.createGain();
    sfx.gain.setValueAtTime(0.88, ctx.currentTime);
    sfx.connect(comp);
    this.sfxGain = sfx;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 1, now + 0.06);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ready(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.sfxGain ?? this.ctx.destination };
  }

  private triggerSteelFlash(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    highpassHz: number,
    durationSec: number,
    peakGain: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(highpassHz, now);
    hp.Q.setValueAtTime(0.7, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(hp).connect(g).connect(out);
    src.start(now);
    src.stop(now + durationSec + 0.02);
  }

  private triggerImpactPunch(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    startHz: number,
    endHz: number,
    durationSec: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + durationSec);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + durationSec + 0.02);

    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  private triggerCleanRing(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    freq: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType = 'sine'
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0008, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    osc.connect(g).connect(out);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.025);
  }

  playSwing(step = 1): void {
    const r = this.ready();
    if (!r) return;
    this.triggerSteelFlash(r.ctx, r.out, r.ctx.currentTime, 2200 + step * 350, 0.085, 0.095 + step * 0.015);
  }

  playHit(heavy = false): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    this.triggerImpactPunch(
      ctx,
      out,
      now,
      heavy ? 148 : 195 + (Math.random() - 0.5) * 20,
      40,
      heavy ? 0.11 : 0.068,
      heavy ? 0.24 : 0.15
    );
    this.triggerSteelFlash(ctx, out, now, heavy ? 2400 : 3000, 0.045, heavy ? 0.11 : 0.07);
  }

  playParry(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    this.triggerSteelFlash(ctx, out, now, 4200, 0.055, 0.13);
    this.triggerCleanRing(ctx, out, now, 1046.5, 0.44, 0.16, 'triangle');
    this.triggerCleanRing(ctx, out, now, 1567.98, 0.36, 0.09, 'sine');
    this.triggerCleanRing(ctx, out, now, 2349.32, 0.28, 0.06, 'sine');
  }

  playSkill(skillType: SectConfig['skillType'] = 'pierce_dash'): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;

    if (skillType === 'pierce_dash') {
      this.triggerImpactPunch(ctx, out, now, 118, 46, 0.068, 0.19);
      this.triggerSteelFlash(ctx, out, now, 3800, 0.075, 0.16);
      this.triggerCleanRing(ctx, out, now, 880, 0.24, 0.11, 'triangle');
      this.triggerCleanRing(ctx, out, now + 0.018, 1318.51, 0.22, 0.075, 'sine');
      this.triggerCleanRing(ctx, out, now + 0.032, 1760, 0.19, 0.045, 'sine');
    } else if (skillType === 'taiji_vortex') {
      this.triggerImpactPunch(ctx, out, now, 108, 44, 0.072, 0.16);
      this.triggerSteelFlash(ctx, out, now, 4600, 0.055, 0.08);
      this.triggerCleanRing(ctx, out, now, 587.33, 0.36, 0.11, 'sine');
      this.triggerCleanRing(ctx, out, now + 0.025, 880, 0.32, 0.08, 'sine');
      this.triggerCleanRing(ctx, out, now + 0.05, 1174.66, 0.26, 0.05, 'sine');
    } else if (skillType === 'dragon_palm') {
      this.triggerImpactPunch(ctx, out, now, 126, 36, 0.11, 0.30);
      this.triggerSteelFlash(ctx, out, now, 2600, 0.05, 0.13);
      this.triggerCleanRing(ctx, out, now, 110, 0.32, 0.14, 'triangle');
      this.triggerCleanRing(ctx, out, now, 164.81, 0.28, 0.09, 'sine');
    } else {
      this.triggerImpactPunch(ctx, out, now, 115, 52, 0.06, 0.14);
      this.triggerSteelFlash(ctx, out, now, 4400, 0.06, 0.11);
      this.triggerCleanRing(ctx, out, now, 1174.66, 0.28, 0.09, 'sine');
      this.triggerCleanRing(ctx, out, now + 0.03, 1760, 0.24, 0.065, 'sine');
    }
  }

  playUltimate(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    this.triggerImpactPunch(ctx, out, now, 104, 34, 0.13, 0.30);
    this.triggerSteelFlash(ctx, out, now, 4000, 0.085, 0.16);
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      this.triggerCleanRing(
        ctx,
        out,
        now + idx * 0.028,
        freq,
        0.44 - idx * 0.04,
        0.10 - idx * 0.014,
        idx === 0 ? 'triangle' : 'sine'
      );
    });
  }

  playDash(): void {
    const r = this.ready();
    if (!r) return;
    this.triggerSteelFlash(r.ctx, r.out, r.ctx.currentTime, 2500, 0.075, 0.075);
  }

  playTelegraph(): void {
    const r = this.ready();
    if (!r) return;
    this.triggerCleanRing(r.ctx, r.out, r.ctx.currentTime, 720, 0.045, 0.055, 'triangle');
  }

  destroy(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}

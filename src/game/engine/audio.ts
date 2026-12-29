import { ArenaId, SectConfig } from '../types';
import {
  AmbientMood,
  buildAmbientPhrase,
  getAmbientMood,
  getAmbientNextGapMs,
} from './ambientConfig';

const BGM_STORAGE_KEY = 'blade_shadow_bgm_muted';

function loadBgmMutedPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveBgmMutedPref(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BGM_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors (private mode / quota).
  }
}

/**
 * Procedural Web Audio wuxia synthesizer:
 * - Crisp, short steel clashes, blade slices, palm/sword skill hits, and wooden telegraph taps.
 * - Lightweight, offline-safe ambient wind bed + gentle pentatonic guqin phrasing per arena
 *   (independently toggleable and automatically ducked on pause or background tab).
 */
export class WuxiaAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmDelay: DelayNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGainNode: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneGainNode: GainNode | null = null;
  private phraseTimer: ReturnType<typeof setTimeout> | null = null;
  private bellCountdown = 2;

  private muted = false;
  private bgmMuted = loadBgmMutedPref();
  private ambientArena: ArenaId = 'huashan_peak';
  private ambientActive = false;
  private ambientPaused = false;
  private bossActive = false;
  private tabHidden = false;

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
      this.buildWindBuffer();
      this.startAmbientBeds();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncAmbientState();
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

    const bgm = ctx.createGain();
    bgm.gain.setValueAtTime(this.targetBgmGain(), ctx.currentTime);
    bgm.connect(master);
    this.bgmGain = bgm;

    // Gentle pavilion slapback delay for sparse plucked guqin notes
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.36, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.32, ctx.currentTime);
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0.38, ctx.currentTime);
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.setValueAtTime(1450, ctx.currentTime);
    delay.connect(damp).connect(feedback).connect(delay);
    damp.connect(wet).connect(bgm);
    this.bgmDelay = delay;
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

  private buildWindBuffer(): void {
    if (!this.ctx) return;
    // 3-second soft brown/pinkish noise looped seamlessly for natural mountain breeze
    const len = Math.floor(this.ctx.sampleRate * 3.0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.1;
    }
    // Cross-fade loop tail into head to remove any audible click
    const fade = Math.min(2048, Math.floor(len * 0.08));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i] * t + data[len - fade + i] * (1 - t);
    }
    this.windBuffer = buf;
  }

  private startAmbientBeds(): void {
    if (!this.ctx || !this.bgmGain || !this.windBuffer || this.windSource) return;
    const ctx = this.ctx;
    const mood = getAmbientMood(this.ambientArena);
    const now = ctx.currentTime;

    // Looping mountain wind filtered by a slow-sweeping bandpass
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.windBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(mood.windCenterHz, now);
    windFilter.Q.setValueAtTime(mood.windQ, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.085, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(140, now);
    lfo.connect(lfoGain).connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(mood.windGain, now);

    windSrc.connect(windFilter).connect(windGain).connect(this.bgmGain);
    windSrc.start(now);
    lfo.start(now);

    this.windSource = windSrc;
    this.windFilter = windFilter;
    this.windGainNode = windGain;
    this.windLfo = lfo;

    // Ultra-subtle root + fifth atmospheric pad
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(mood.droneGain, now);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(460, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(mood.droneHz, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(mood.fifthHz, now);
    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.32, now);

    oscA.connect(droneFilter);
    oscB.connect(gainB).connect(droneFilter);
    droneFilter.connect(droneGain).connect(this.bgmGain);
    oscA.start(now);
    oscB.start(now);

    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.droneGainNode = droneGain;
  }

  private targetBgmGain(): number {
    if (this.muted || this.bgmMuted || this.tabHidden || !this.ambientActive) return 0;
    return this.ambientPaused ? 0.25 : 1.0;
  }

  private syncAmbientState(): void {
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
      this.bgmGain.gain.linearRampToValueAtTime(this.targetBgmGain(), now + 0.35);
    }
    const shouldSchedule =
      this.ctx !== null &&
      !this.muted &&
      !this.bgmMuted &&
      !this.tabHidden &&
      this.ambientActive &&
      !this.ambientPaused;
    if (shouldSchedule) {
      if (this.phraseTimer === null) {
        this.scheduleNextPhrase(900);
      }
    } else {
      this.clearPhraseTimer();
    }
  }

  private clearPhraseTimer(): void {
    if (this.phraseTimer !== null) {
      clearTimeout(this.phraseTimer);
      this.phraseTimer = null;
    }
  }

  private applyMoodToBeds(mood: AmbientMood): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.windFilter && this.windGainNode) {
      this.windFilter.frequency.cancelScheduledValues(now);
      this.windFilter.frequency.linearRampToValueAtTime(mood.windCenterHz, now + 0.8);
      this.windFilter.Q.linearRampToValueAtTime(mood.windQ, now + 0.8);
      this.windGainNode.gain.cancelScheduledValues(now);
      this.windGainNode.gain.linearRampToValueAtTime(
        mood.windGain * (this.bossActive ? 1.2 : 1.0),
        now + 0.8
      );
    }
    if (this.droneOscA && this.droneOscB && this.droneGainNode) {
      this.droneOscA.frequency.linearRampToValueAtTime(mood.droneHz, now + 0.8);
      this.droneOscB.frequency.linearRampToValueAtTime(mood.fifthHz, now + 0.8);
      this.droneGainNode.gain.cancelScheduledValues(now);
      this.droneGainNode.gain.linearRampToValueAtTime(
        mood.droneGain * (this.bossActive ? 1.35 : 1.0),
        now + 0.8
      );
    }
  }

  private scheduleNextPhrase(overrideMs?: number): void {
    this.clearPhraseTimer();
    const mood = getAmbientMood(this.ambientArena);
    const delayMs = overrideMs ?? getAmbientNextGapMs(mood, this.bossActive, Math.random());
    this.phraseTimer = setTimeout(() => {
      this.phraseTimer = null;
      if (
        !this.ctx ||
        this.ctx.state !== 'running' ||
        this.muted ||
        this.bgmMuted ||
        this.tabHidden ||
        !this.ambientActive ||
        this.ambientPaused
      ) {
        return;
      }
      this.playAmbientPhrase(getAmbientMood(this.ambientArena));
      this.scheduleNextPhrase();
    }, delayMs);
  }

  private playAmbientPhrase(mood: AmbientMood): void {
    if (!this.ctx || !this.bgmGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = buildAmbientPhrase(mood, this.bossActive, Math.random);

    for (const note of notes) {
      const start = now + note.offsetSec;
      const osc = ctx.createOscillator();
      osc.type = mood.pluckType;
      osc.frequency.setValueAtTime(note.freqHz, start);
      // Slight gentle pitch settle for plucked-string realism
      osc.frequency.exponentialRampToValueAtTime(note.freqHz * 0.996, start + note.durationSec);

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(note.freqHz * 2, start);
      const ovGain = ctx.createGain();
      ovGain.gain.setValueAtTime(0.22, start);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2600, note.freqHz * 4.5), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, note.freqHz * 1.4), start + note.durationSec);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0005, start);
      g.gain.linearRampToValueAtTime(note.gain, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);

      osc.connect(filter);
      overtone.connect(ovGain).connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      if (this.bgmDelay) {
        g.connect(this.bgmDelay);
      }

      osc.start(start);
      overtone.start(start);
      osc.stop(start + note.durationSec + 0.04);
      overtone.stop(start + note.durationSec + 0.04);
    }

    if (mood.hasBell) {
      this.bellCountdown -= 1;
      if (this.bellCountdown <= 0) {
        this.bellCountdown = 3 + Math.floor(Math.random() * 2);
        this.playDistantBell(ctx, this.bgmGain, now + 0.12, mood.droneHz * 2);
      }
    }
  }

  private playDistantBell(ctx: AudioContext, out: AudioNode, start: number, freq: number): void {
    const partials = [
      { mult: 1.0, gain: 0.036, dur: 4.2 },
      { mult: 2.01, gain: 0.016, dur: 2.8 },
      { mult: 2.98, gain: 0.009, dur: 1.9 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0004, start);
      g.gain.linearRampToValueAtTime(p.gain, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0004, start + p.dur);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + p.dur + 0.05);
    }
  }

  setAmbientScene(arenaId: ArenaId, active: boolean, paused: boolean): void {
    const changedArena = this.ambientArena !== arenaId;
    this.ambientArena = arenaId;
    this.ambientActive = active;
    this.ambientPaused = paused;
    if (changedArena) {
      this.applyMoodToBeds(getAmbientMood(arenaId));
    }
    this.syncAmbientState();
  }

  setBossIntensity(active: boolean): void {
    if (this.bossActive === active) return;
    this.bossActive = active;
    this.applyMoodToBeds(getAmbientMood(this.ambientArena));
  }

  setTabHidden(hidden: boolean): void {
    if (this.tabHidden === hidden) return;
    this.tabHidden = hidden;
    this.syncAmbientState();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 1, now + 0.06);
    }
    this.syncAmbientState();
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setBgmMuted(muted: boolean): void {
    this.bgmMuted = muted;
    saveBgmMutedPref(muted);
    this.syncAmbientState();
  }

  isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  toggleBgm(): boolean {
    this.setBgmMuted(!this.bgmMuted);
    return this.bgmMuted;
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

  playLootChime(tier: 'epic' | 'legendary' | 'immortal'): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    if (tier === 'immortal') {
      // Resonant celestial red-tier arpeggio
      const notes = [587.33, 880, 1174.66, 1479.98, 1760];
      notes.forEach((freq, idx) => {
        this.triggerCleanRing(
          ctx,
          out,
          now + idx * 0.055,
          freq,
          0.95 - idx * 0.06,
          0.11 - idx * 0.012,
          idx < 2 ? 'triangle' : 'sine'
        );
      });
    } else if (tier === 'legendary') {
      const notes = [523.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        this.triggerCleanRing(ctx, out, now + idx * 0.05, freq, 0.62, 0.085, 'sine');
      });
    } else {
      this.triggerCleanRing(ctx, out, now, 659.25, 0.34, 0.065, 'sine');
      this.triggerCleanRing(ctx, out, now + 0.05, 987.77, 0.38, 0.055, 'sine');
    }
  }

  destroy(): void {
    this.clearPhraseTimer();
    try {
      this.windSource?.stop();
      this.windLfo?.stop();
      this.droneOscA?.stop();
      this.droneOscB?.stop();
    } catch {
      // Ignore already-stopped nodes.
    }
    this.windSource = null;
    this.windFilter = null;
    this.windGainNode = null;
    this.windLfo = null;
    this.droneOscA = null;
    this.droneOscB = null;
    this.droneGainNode = null;
    this.bgmDelay = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.noiseBuffer = null;
    this.windBuffer = null;
  }
}

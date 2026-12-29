import { ArenaId } from '../types';

export interface AmbientMood {
  arenaId: ArenaId;
  /** Fundamental drone frequency in Hz. */
  droneHz: number;
  /** Fifth or subtle upper drone frequency in Hz. */
  fifthHz: number;
  /** Center cutoff frequency for the looping breeze filter. */
  windCenterHz: number;
  /** Bandpass Q for the mountain/courtyard wind. */
  windQ: number;
  /** Relative wind loudness (0..1 multiplier on ambient bus). */
  windGain: number;
  /** Relative drone loudness (0..1 multiplier on ambient bus). */
  droneGain: number;
  /** Pentatonic scale note frequencies (Hz) for sparse plucked motifs. */
  scaleHz: readonly number[];
  /** Base min/max interval in ms between calm plucked phrases. */
  phraseGapMs: readonly [number, number];
  /** Optional distant temple bronze bell overtone. */
  hasBell: boolean;
  /** Preferred waveform warmth for plucked tone body. */
  pluckType: OscillatorType;
}

export const AMBIENT_MOODS: Record<ArenaId, AmbientMood> = {
  huashan_peak: {
    arenaId: 'huashan_peak',
    droneHz: 146.83, // D3
    fifthHz: 220.0, // A3
    windCenterHz: 520,
    windQ: 0.75,
    windGain: 0.045,
    droneGain: 0.018,
    scaleHz: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // D major pentatonic
    phraseGapMs: [2800, 5200],
    hasBell: false,
    pluckType: 'triangle',
  },
  peach_blossom: {
    arenaId: 'peach_blossom',
    droneHz: 130.81, // C3
    fifthHz: 196.0, // G3
    windCenterHz: 420,
    windQ: 0.65,
    windGain: 0.036,
    droneGain: 0.016,
    scaleHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C major pentatonic
    phraseGapMs: [3000, 5400],
    hasBell: false,
    pluckType: 'sine',
  },
  juxian_hall: {
    arenaId: 'juxian_hall',
    droneHz: 98.0, // G2
    fifthHz: 146.83, // D3
    windCenterHz: 340,
    windQ: 0.8,
    windGain: 0.032,
    droneGain: 0.02,
    scaleHz: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0], // G major pentatonic
    phraseGapMs: [2600, 4800],
    hasBell: false,
    pluckType: 'triangle',
  },
  bright_summit: {
    arenaId: 'bright_summit',
    droneHz: 110.0, // A2
    fifthHz: 164.81, // E3
    windCenterHz: 480,
    windQ: 1.05,
    windGain: 0.05,
    droneGain: 0.022,
    scaleHz: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0], // A minor pentatonic
    phraseGapMs: [2400, 4400],
    hasBell: false,
    pluckType: 'triangle',
  },
  black_wood_cliff: {
    arenaId: 'black_wood_cliff',
    droneHz: 123.47, // B2
    fifthHz: 185.0, // F#3
    windCenterHz: 610,
    windQ: 1.15,
    windGain: 0.056,
    droneGain: 0.023,
    scaleHz: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88], // B minor pentatonic
    phraseGapMs: [2200, 4000],
    hasBell: false,
    pluckType: 'triangle',
  },
  shaolin_pavilion: {
    arenaId: 'shaolin_pavilion',
    droneHz: 87.31, // F2
    fifthHz: 130.81, // C3
    windCenterHz: 310,
    windQ: 0.7,
    windGain: 0.028,
    droneGain: 0.022,
    scaleHz: [174.61, 196.0, 220.0, 261.63, 293.66, 349.23], // F major pentatonic
    phraseGapMs: [3400, 6200],
    hasBell: true,
    pluckType: 'sine',
  },
};

export interface AmbientPhraseNote {
  freqHz: number;
  offsetSec: number;
  durationSec: number;
  gain: number;
}

export function getAmbientMood(arenaId: string | null | undefined): AmbientMood {
  if (arenaId && arenaId in AMBIENT_MOODS) {
    return AMBIENT_MOODS[arenaId as ArenaId];
  }
  return AMBIENT_MOODS.huashan_peak;
}

export function getAmbientNextGapMs(mood: AmbientMood, bossActive: boolean, rand01: number): number {
  const r = Number.isFinite(rand01) ? Math.max(0, Math.min(1, rand01)) : 0.5;
  const [minMs, maxMs] = mood.phraseGapMs;
  const base = minMs + (maxMs - minMs) * r;
  return Math.round(bossActive ? base * 0.72 : base);
}

/**
 * Generates a sparse 2-3 note pentatonic plucked motif (inspired by distant guqin phrasing).
 */
export function buildAmbientPhrase(
  mood: AmbientMood,
  bossActive: boolean,
  rand: () => number = Math.random
): AmbientPhraseNote[] {
  const scale = mood.scaleHz;
  if (scale.length === 0) return [];
  const noteCount = bossActive ? 3 : rand() < 0.55 ? 2 : 3;
  const notes: AmbientPhraseNote[] = [];
  let idx = Math.floor(rand() * scale.length);
  let offsetSec = 0;

  for (let i = 0; i < noteCount; i++) {
    const freqHz = scale[Math.max(0, Math.min(scale.length - 1, idx))];
    const durationSec = (bossActive ? 1.55 : 2.1) + rand() * 0.9;
    const gain = (i === 0 ? 0.055 : 0.042) * (bossActive ? 1.15 : 1.0);
    notes.push({
      freqHz,
      offsetSec: Number(offsetSec.toFixed(3)),
      durationSec: Number(durationSec.toFixed(3)),
      gain: Number(gain.toFixed(4)),
    });
    const step = rand() < 0.5 ? 1 : -1;
    const leap = rand() < 0.25 ? 2 : 1;
    idx = (idx + step * leap + scale.length) % scale.length;
    offsetSec += (bossActive ? 0.42 : 0.62) + rand() * 0.42;
  }

  return notes;
}

import { ArenaTheme } from '../types';

export interface ArenaBackdropSpec {
  src: string;
  /** Extra scale factor so walkable arena bounds stay cleanly over stone ground. */
  coverScale: number;
  /** Vertical focal ratio (0 = top, 0.5 = center, 1 = bottom). */
  focusY: number;
  /** Horizontal focal ratio (0 = left, 0.5 = center, 1 = right). */
  focusX: number;
  /** Warm/cool atmospheric overlay color for sunlit harmony. */
  sunWash: string;
  /** Subtle ambient tint matching each painting's shadows. */
  vignetteColor: string;
  /** Ambient floating mote color (petals, ginkgo, embers, cloud dust). */
  moteColor: string;
  moteKind: 'petal' | 'leaf' | 'ember' | 'mist';
}

export const ARENA_BACKDROPS: Record<string, ArenaBackdropSpec> = {
  huashan_peak: {
    src: '/src/assets/images/arena_huashan_peak_1798440505968.webp',
    coverScale: 1.24,
    focusX: 0.49,
    focusY: 0.52,
    sunWash: 'rgba(255, 224, 160, 0.08)',
    vignetteColor: 'rgba(18, 28, 26, 0.34)',
    moteColor: '#f7e6c4',
    moteKind: 'petal',
  },
  peach_blossom: {
    src: '/src/assets/images/arena_peach_blossom_1798440505558.webp',
    coverScale: 1.06,
    focusX: 0.5,
    focusY: 0.52,
    sunWash: 'rgba(255, 226, 206, 0.07)',
    vignetteColor: 'rgba(20, 32, 26, 0.30)',
    moteColor: '#ffb5c8',
    moteKind: 'petal',
  },
  juxian_hall: {
    src: '/src/assets/images/arena_juxian_hall_1798440506872.webp',
    coverScale: 1.12,
    focusX: 0.5,
    focusY: 0.56,
    sunWash: 'rgba(255, 198, 128, 0.08)',
    vignetteColor: 'rgba(22, 14, 12, 0.38)',
    moteColor: '#f2bd78',
    moteKind: 'leaf',
  },
  bright_summit: {
    src: '/src/assets/images/arena_bright_summit_1798440507284.webp',
    coverScale: 1.26,
    focusX: 0.5,
    focusY: 0.53,
    sunWash: 'rgba(255, 184, 96, 0.11)',
    vignetteColor: 'rgba(20, 14, 16, 0.38)',
    moteColor: '#ffc86b',
    moteKind: 'ember',
  },
  black_wood_cliff: {
    src: '/src/assets/images/arena_black_wood_cliff_1798440507789.webp',
    coverScale: 1.16,
    focusX: 0.5,
    focusY: 0.56,
    sunWash: 'rgba(235, 108, 126, 0.07)',
    vignetteColor: 'rgba(18, 10, 22, 0.42)',
    moteColor: '#ff7d96',
    moteKind: 'petal',
  },
  shaolin_pavilion: {
    src: '/src/assets/images/arena_shaolin_pavilion_1798440507392.webp',
    coverScale: 1.18,
    focusX: 0.5,
    focusY: 0.55,
    sunWash: 'rgba(255, 214, 130, 0.09)',
    vignetteColor: 'rgba(24, 18, 12, 0.34)',
    moteColor: '#f7d574',
    moteKind: 'leaf',
  },
};

const imageCache = new Map<string, HTMLImageElement>();
const bakedBackdropCache = new Map<string, HTMLCanvasElement>();

export function getArenaBackdropImage(arenaId: string): HTMLImageElement | null {
  const spec = ARENA_BACKDROPS[arenaId];
  if (!spec || typeof Image === 'undefined') return null;
  let img = imageCache.get(arenaId);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = spec.src;
    imageCache.set(arenaId, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadArenaBackdrop(arenaId: string): void {
  getArenaBackdropImage(arenaId);
}

function getOrCreateBakedBackdrop(
  arena: ArenaTheme,
  img: HTMLImageElement,
  spec: ArenaBackdropSpec
): HTMLCanvasElement {
  const key = `${arena.id}:${arena.width}x${arena.height}`;
  const existing = bakedBackdropCache.get(key);
  if (existing) return existing;

  const off = document.createElement('canvas');
  off.width = arena.width;
  off.height = arena.height;
  const octx = off.getContext('2d');
  if (octx) {
    const targetW = arena.width + 160;
    const targetH = arena.height + 160;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const targetAspect = targetW / targetH;

    let drawW = targetW;
    let drawH = targetH;
    if (imgAspect > targetAspect) {
      drawH = targetH;
      drawW = drawH * imgAspect;
    } else {
      drawW = targetW;
      drawH = drawW / imgAspect;
    }

    drawW *= spec.coverScale;
    drawH *= spec.coverScale;

    const ox = arena.width * 0.5 - drawW * spec.focusX;
    const oy = arena.height * 0.5 - drawH * spec.focusY;

    octx.drawImage(img, ox, oy, drawW, drawH);

    // Baked sunlit warm gradient wash from upper-right to harmonize actors with terrain
    const sun = octx.createLinearGradient(arena.width, 0, 0, arena.height);
    sun.addColorStop(0, spec.sunWash);
    sun.addColorStop(0.55, 'rgba(0,0,0,0)');
    sun.addColorStop(1, 'rgba(10, 16, 18, 0.14)');
    octx.fillStyle = sun;
    octx.fillRect(0, 0, arena.width, arena.height);

    // Baked ink edge feather around arena boundary
    octx.strokeStyle = 'rgba(12, 16, 16, 0.36)';
    octx.lineWidth = 22;
    octx.strokeRect(11, 11, arena.width - 22, arena.height - 22);
    octx.strokeStyle = 'rgba(207, 160, 65, 0.18)';
    octx.lineWidth = 1.5;
    octx.strokeRect(24, 24, arena.width - 48, arena.height - 48);
  }
  bakedBackdropCache.set(key, off);
  return off;
}

/**
 * Draws the hand-painted ink-wash backdrop seamlessly covering the full arena bounds.
 * Returns true if the painted image was ready and drawn.
 */
export function drawArenaBackdropImage(
  ctx: CanvasRenderingContext2D,
  arena: ArenaTheme,
  time: number
): boolean {
  const spec = ARENA_BACKDROPS[arena.id];
  const img = getArenaBackdropImage(arena.id);
  if (!spec || !img) return false;

  const baked = getOrCreateBakedBackdrop(arena, img, spec);
  ctx.drawImage(baked, 0, 0);

  // Subtle living pond shimmer on Peach Blossom (without drawing a crude flat oval)
  if (arena.id === 'peach_blossom' && arena.pond) {
    ctx.save();
    const px = arena.pond.x + 25;
    const py = arena.pond.y + 10;
    ctx.strokeStyle = 'rgba(218, 244, 238, 0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.32 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - phase) * 0.38;
      ctx.beginPath();
      ctx.ellipse(px, py, 24 + phase * 62, 16 + phase * 42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  return true;
}

/**
 * Draws gentle floating foreground ambience (petals, ginkgo leaves, glowing embers)
 * so every screenshot and short video clip feels alive.
 */
export function drawScreenAmbientMotes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  arenaId: string,
  time: number
): void {
  const spec = ARENA_BACKDROPS[arenaId];
  if (!spec) return;
  const count = spec.moteKind === 'ember' ? 24 : 18;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 137.508;
    const speedX = spec.moteKind === 'ember' ? 14 : 26 + (i % 4) * 8;
    const speedY = spec.moteKind === 'ember' ? -28 - (i % 3) * 10 : 18 + (i % 5) * 6;
    const rawX = (seed * 11.3 + time * speedX + Math.sin(time * 0.9 + i) * 28) % (width + 80);
    const rawY = (seed * 7.9 + time * speedY + Math.cos(time * 0.7 + i) * 14) % (height + 80);
    const x = rawX < -40 ? rawX + width + 80 : rawX - 40;
    const y = rawY < -40 ? rawY + height + 80 : rawY - 40;
    const alpha = 0.25 + ((i * 17) % 10) * 0.045;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = spec.moteColor;
    if (spec.moteKind === 'ember') {
      const r = 1.6 + (i % 3) * 0.9;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.moteKind === 'leaf') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 0.8 + i);
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.quadraticCurveTo(5.5, 0, 0, 4.5);
      ctx.quadraticCurveTo(-5.5, 0, 0, -4.5);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 1.1 + i * 0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5 + (i % 2) * 1.6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

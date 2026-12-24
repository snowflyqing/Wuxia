import { PixelSpriteKey } from './pixelSprites';

export interface SpriteAssetSpec {
  key: PixelSpriteKey;
  src: string;
  crop: { x: number; y: number; w: number; h: number };
  worldHeight: number;
  anchorY: number;
  defaultFacesRight: boolean;
}

export const WUXIA_SPRITE_ASSETS: Record<PixelSpriteKey, SpriteAssetSpec> = {
  sect_huashan: {
    key: 'sect_huashan',
    src: '/src/assets/images/hero_huashan_wuxia_1798073984746.jpg',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_wudang: {
    key: 'sect_wudang',
    src: '/src/assets/images/hero_wudang_wuxia_1798073984628.jpg',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_gaibang: {
    key: 'sect_gaibang',
    src: '/src/assets/images/hero_gaibang_wuxia_1798073984434.jpg',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_emei: {
    key: 'sect_emei',
    src: '/src/assets/images/hero_emei_wuxia_1798073986988.jpg',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 86,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_bandit: {
    key: 'enemy_bandit',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.jpg',
    crop: { x: 0.0, y: 0.05, w: 0.34, h: 0.9 },
    worldHeight: 78,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_assassin: {
    key: 'enemy_assassin',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.jpg',
    crop: { x: 0.34, y: 0.05, w: 0.33, h: 0.9 },
    worldHeight: 78,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_charger: {
    key: 'enemy_charger',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.jpg',
    crop: { x: 0.67, y: 0.05, w: 0.33, h: 0.9 },
    worldHeight: 92,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_zuoleng: {
    key: 'boss_zuoleng',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.jpg',
    crop: { x: 0.0, y: 0.0, w: 0.5, h: 0.5 },
    worldHeight: 112,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_meichaofeng: {
    key: 'boss_meichaofeng',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.jpg',
    crop: { x: 0.5, y: 0.0, w: 0.5, h: 0.5 },
    worldHeight: 110,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_qiuqianren: {
    key: 'boss_qiuqianren',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.jpg',
    crop: { x: 0.0, y: 0.5, w: 0.5, h: 0.5 },
    worldHeight: 112,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_xiexun: {
    key: 'boss_xiexun',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.jpg',
    crop: { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
};

export interface PreparedWuxiaSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
}

const imagePromiseCache = new Map<string, Promise<HTMLImageElement | null>>();
const processedSpriteCache = new Map<PixelSpriteKey, PreparedWuxiaSprite | null>();
const spriteLoadListeners = new Set<() => void>();

export function onWuxiaSpriteLoaded(cb: () => void): () => void {
  spriteLoadListeners.add(cb);
  return () => spriteLoadListeners.delete(cb);
}

function loadSourceImage(src: string): Promise<HTMLImageElement | null> {
  const existing = imagePromiseCache.get(src);
  if (existing) return existing;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imagePromiseCache.set(src, p);
  return p;
}

function isOuterChromaGreen(r: number, g: number, b: number): boolean {
  const maxRB = r > b ? r : b;
  return g > 135 && g - maxRB > 48 && maxRB < 165;
}

function isPureNeonGreenHole(r: number, g: number, b: number): boolean {
  const maxRB = r > b ? r : b;
  return g > 185 && g - maxRB > 92 && r < 105 && b < 105;
}

function extractTransparentSprite(
  img: HTMLImageElement,
  spec: SpriteAssetSpec
): PreparedWuxiaSprite | null {
  if (typeof document === 'undefined') return null;

  const sx = Math.floor(img.naturalWidth * spec.crop.x);
  const sy = Math.floor(img.naturalHeight * spec.crop.y);
  const sw = Math.max(1, Math.floor(img.naturalWidth * spec.crop.w));
  const sh = Math.max(1, Math.floor(img.naturalHeight * spec.crop.h));

  // Downscale oversized source crop slightly for crisp fast per-pixel processing (~320px max side)
  const maxDim = 340;
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(16, Math.round(sw * scale));
  const h = Math.max(16, Math.round(sh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;

  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Border-seeded flood-fill background removal (protects interior green props)
  const visited = new Uint8Array(w * h);
  const removed = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (px: number, py: number) => {
    const idx = py * w + px;
    if (visited[idx]) return;
    visited[idx] = 1;
    const o = idx * 4;
    if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < w ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y + 1 < h ? idx + w : -1,
    ];
    for (let n = 0; n < 4; n++) {
      const ni = neighbors[n];
      if (ni < 0 || visited[ni]) continue;
      visited[ni] = 1;
      const o = ni * 4;
      if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
        removed[ni] = 1;
        queue[tail++] = ni;
      }
    }
  }

  // 2. Remove any enclosed pure-neon-green interior gaps (e.g. between arm & waist or ribbons)
  for (let i = 0; i < w * h; i++) {
    if (removed[i]) {
      data[i * 4 + 3] = 0;
      continue;
    }
    const o = i * 4;
    if (isPureNeonGreenHole(data[o], data[o + 1], data[o + 2])) {
      removed[i] = 1;
      data[o + 3] = 0;
    }
  }

  // 3. Anti-halo green despill on pixels bordering transparent pixels (2-pixel ring)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (removed[idx]) continue;
        const touchesRemoved =
          (x > 0 && removed[idx - 1]) ||
          (x + 1 < w && removed[idx + 1]) ||
          (y > 0 && removed[idx - w]) ||
          (y + 1 < h && removed[idx + w]);
        if (!touchesRemoved) continue;

        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const maxRB = r > b ? r : b;
        if (g > maxRB + 14) {
          data[o + 1] = Math.min(g, maxRB + 6);
          if (pass === 0 && g - maxRB > 36) {
            data[o + 3] = Math.round(data[o + 3] * 0.45);
          }
        }
      }
    }
  }

  // 4. Trim transparent bounding box tightly around character
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  wctx.putImageData(imgData, 0, 0);

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = trimW;
  out.height = trimH;
  const octx = out.getContext('2d');
  if (!octx) return null;
  octx.drawImage(work, minX, minY, trimW, trimH, 0, 0, trimW, trimH);

  // Pre-build white hit-flash silhouette
  const flash = document.createElement('canvas');
  flash.width = trimW;
  flash.height = trimH;
  const fctx = flash.getContext('2d');
  if (fctx) {
    fctx.drawImage(out, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#fff8e8';
    fctx.fillRect(0, 0, trimW, trimH);
  }

  return { canvas: out, flashCanvas: flash, width: trimW, height: trimH };
}

export function getPreparedWuxiaSprite(key: PixelSpriteKey): PreparedWuxiaSprite | null {
  if (processedSpriteCache.has(key)) {
    return processedSpriteCache.get(key) ?? null;
  }
  if (typeof document === 'undefined') return null;

  // Mark pending so we only kick off loading once per key
  processedSpriteCache.set(key, null);
  const spec = WUXIA_SPRITE_ASSETS[key];
  void loadSourceImage(spec.src).then((img) => {
    if (!img) return;
    const prepared = extractTransparentSprite(img, spec);
    if (prepared) {
      processedSpriteCache.set(key, prepared);
      for (const listener of spriteLoadListeners) {
        listener();
      }
    }
  });
  return null;
}

export function preloadAllWuxiaSprites(): void {
  for (const key of Object.keys(WUXIA_SPRITE_ASSETS) as PixelSpriteKey[]) {
    getPreparedWuxiaSprite(key);
  }
}

export function drawWuxiaCharacterSprite(
  ctx: CanvasRenderingContext2D,
  key: PixelSpriteKey,
  options: {
    x?: number;
    y?: number;
    facingRight?: boolean;
    flashWhite?: boolean;
    scaleMult?: number;
    tilt?: number;
  } = {}
): boolean {
  const prepared = getPreparedWuxiaSprite(key);
  if (!prepared) return false;

  const spec = WUXIA_SPRITE_ASSETS[key];
  const targetH = spec.worldHeight * (options.scaleMult ?? 1);
  const targetW = (prepared.width / prepared.height) * targetH;

  ctx.save();
  if (options.x !== undefined || options.y !== undefined) {
    ctx.translate(options.x ?? 0, options.y ?? 0);
  }
  if (options.tilt) {
    ctx.rotate(options.tilt);
  }
  const flip = (options.facingRight ?? true) !== spec.defaultFacesRight;
  if (flip) {
    ctx.scale(-1, 1);
  }
  const srcCanvas = options.flashWhite ? prepared.flashCanvas : prepared.canvas;
  ctx.drawImage(srcCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);
  ctx.restore();
  return true;
}

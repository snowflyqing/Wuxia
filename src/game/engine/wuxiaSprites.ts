import { ActorRigPose, WeaponVisualKind } from './actorRig';
import { LEG_SLICE_START_FRAC, detectLegSplitFromAlpha } from './legArticulation';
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
    src: '/src/assets/images/hero_huashan_wuxia_1798073984746.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_wudang: {
    key: 'sect_wudang',
    src: '/src/assets/images/hero_wudang_wuxia_1798073984628.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_gaibang: {
    key: 'sect_gaibang',
    src: '/src/assets/images/hero_gaibang_wuxia_1798073984434.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_emei: {
    key: 'sect_emei',
    src: '/src/assets/images/hero_emei_wuxia_1798073986988.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 86,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_bandit: {
    key: 'enemy_bandit',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.webp',
    crop: { x: 0.0, y: 0.05, w: 0.34, h: 0.9 },
    worldHeight: 78,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_assassin: {
    key: 'enemy_assassin',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.webp',
    crop: { x: 0.34, y: 0.05, w: 0.33, h: 0.9 },
    worldHeight: 78,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_charger: {
    key: 'enemy_charger',
    src: '/src/assets/images/enemies_wuxia_lineup_1798073987340.webp',
    crop: { x: 0.67, y: 0.05, w: 0.33, h: 0.9 },
    worldHeight: 92,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  // Chapter 2: 绯樱渡口
  enemy_peach_bandit: {
    key: 'enemy_peach_bandit',
    src: '/src/assets/images/enemies_peach_lineup_1798129361294.webp',
    crop: { x: 0.005, y: 0.03, w: 0.318, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_peach_assassin: {
    key: 'enemy_peach_assassin',
    src: '/src/assets/images/enemies_peach_lineup_1798129361294.webp',
    crop: { x: 0.343, y: 0.03, w: 0.315, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_peach_charger: {
    key: 'enemy_peach_charger',
    src: '/src/assets/images/enemies_peach_lineup_1798129361294.webp',
    crop: { x: 0.676, y: 0.03, w: 0.32, h: 0.94 },
    worldHeight: 94,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  // Chapter 3: 啸风山庄
  enemy_juxian_bandit: {
    key: 'enemy_juxian_bandit',
    src: '/src/assets/images/enemies_juxian_lineup_1798129361458.webp',
    crop: { x: 0.005, y: 0.03, w: 0.318, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_juxian_assassin: {
    key: 'enemy_juxian_assassin',
    src: '/src/assets/images/enemies_juxian_lineup_1798129361458.webp',
    crop: { x: 0.343, y: 0.03, w: 0.315, h: 0.94 },
    worldHeight: 80,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_juxian_charger: {
    key: 'enemy_juxian_charger',
    src: '/src/assets/images/enemies_juxian_lineup_1798129361458.webp',
    crop: { x: 0.676, y: 0.03, w: 0.32, h: 0.94 },
    worldHeight: 96,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  // Chapter 4: 赤霄古坛
  enemy_bright_bandit: {
    key: 'enemy_bright_bandit',
    src: '/src/assets/images/enemies_bright_lineup_1798129363237.webp',
    crop: { x: 0.005, y: 0.03, w: 0.318, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_bright_assassin: {
    key: 'enemy_bright_assassin',
    src: '/src/assets/images/enemies_bright_lineup_1798129363237.webp',
    crop: { x: 0.343, y: 0.03, w: 0.315, h: 0.94 },
    worldHeight: 80,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_bright_charger: {
    key: 'enemy_bright_charger',
    src: '/src/assets/images/enemies_bright_lineup_1798129363237.webp',
    crop: { x: 0.676, y: 0.03, w: 0.32, h: 0.94 },
    worldHeight: 96,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  // Chapter 5: 断云崖顶
  enemy_blackwood_bandit: {
    key: 'enemy_blackwood_bandit',
    src: '/src/assets/images/enemies_blackwood_lineup_1798129363269.webp',
    crop: { x: 0.005, y: 0.03, w: 0.318, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_blackwood_assassin: {
    key: 'enemy_blackwood_assassin',
    src: '/src/assets/images/enemies_blackwood_lineup_1798129363269.webp',
    crop: { x: 0.343, y: 0.03, w: 0.315, h: 0.94 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_blackwood_charger: {
    key: 'enemy_blackwood_charger',
    src: '/src/assets/images/enemies_blackwood_lineup_1798129363269.webp',
    crop: { x: 0.676, y: 0.03, w: 0.32, h: 0.94 },
    worldHeight: 96,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  // Chapter 6: 古刹梵音阁
  enemy_shaolin_bandit: {
    key: 'enemy_shaolin_bandit',
    src: '/src/assets/images/enemies_shaolin_lineup_1798129363389.webp',
    crop: { x: 0.005, y: 0.03, w: 0.318, h: 0.94 },
    worldHeight: 84,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_shaolin_assassin: {
    key: 'enemy_shaolin_assassin',
    src: '/src/assets/images/enemies_shaolin_lineup_1798129363389.webp',
    crop: { x: 0.343, y: 0.03, w: 0.315, h: 0.94 },
    worldHeight: 82,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_shaolin_charger: {
    key: 'enemy_shaolin_charger',
    src: '/src/assets/images/enemies_shaolin_lineup_1798129363389.webp',
    crop: { x: 0.676, y: 0.03, w: 0.322, h: 0.94 },
    worldHeight: 98,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_zuoleng: {
    key: 'boss_zuoleng',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.webp',
    crop: { x: 0.0, y: 0.0, w: 0.5, h: 0.5 },
    worldHeight: 112,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_meichaofeng: {
    key: 'boss_meichaofeng',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.webp',
    crop: { x: 0.5, y: 0.0, w: 0.5, h: 0.5 },
    worldHeight: 110,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_qiuqianren: {
    key: 'boss_qiuqianren',
    src: '/src/assets/images/boss_tiemian_sprite_1798128204781.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_xiexun: {
    key: 'boss_xiexun',
    src: '/src/assets/images/bosses_wuxia_grid_1798073987892.webp',
    crop: { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_dongfang: {
    key: 'boss_dongfang',
    src: '/src/assets/images/boss_dongfang_sprite_1798128205185.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_saodi: {
    key: 'boss_saodi',
    src: '/src/assets/images/boss_saodi_sprite_1798128204968.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_yucanghai: {
    key: 'boss_yucanghai',
    src: '/src/assets/images/bosses_huashan_peach_lineup_1798129804697.webp',
    crop: { x: 0.01, y: 0.02, w: 0.35, h: 0.96 },
    worldHeight: 108,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_yuebuqun: {
    key: 'boss_yuebuqun',
    src: '/src/assets/images/bosses_huashan_peach_lineup_1798129804697.webp',
    crop: { x: 0.37, y: 0.02, w: 0.31, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_ouyangke: {
    key: 'boss_ouyangke',
    src: '/src/assets/images/bosses_huashan_peach_lineup_1798129804697.webp',
    crop: { x: 0.685, y: 0.02, w: 0.305, h: 0.96 },
    worldHeight: 110,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_ouyangfeng: {
    key: 'boss_ouyangfeng',
    src: '/src/assets/images/bosses_peach_juxian_lineup_1798129806878.webp',
    crop: { x: 0.005, y: 0.02, w: 0.38, h: 0.96 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_murongfu: {
    key: 'boss_murongfu',
    src: '/src/assets/images/bosses_peach_juxian_lineup_1798129806878.webp',
    crop: { x: 0.388, y: 0.02, w: 0.255, h: 0.96 },
    worldHeight: 112,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_dingchunqiu: {
    key: 'boss_dingchunqiu',
    src: '/src/assets/images/bosses_peach_juxian_lineup_1798129806878.webp',
    crop: { x: 0.648, y: 0.02, w: 0.35, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_luzhangke: {
    key: 'boss_luzhangke',
    src: '/src/assets/images/bosses_bright_blackwood_lineup_1798129805301.webp',
    crop: { x: 0.02, y: 0.02, w: 0.31, h: 0.96 },
    worldHeight: 112,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_chengkun: {
    key: 'boss_chengkun',
    src: '/src/assets/images/bosses_bright_blackwood_lineup_1798129805301.webp',
    crop: { x: 0.338, y: 0.02, w: 0.322, h: 0.96 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_tongbaixiong: {
    key: 'boss_tongbaixiong',
    src: '/src/assets/images/bosses_bright_blackwood_lineup_1798129805301.webp',
    crop: { x: 0.665, y: 0.02, w: 0.33, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_renwoxing: {
    key: 'boss_renwoxing',
    src: '/src/assets/images/bosses_blackwood_shaolin_lineup_1798129805899.webp',
    crop: { x: 0.005, y: 0.02, w: 0.365, h: 0.96 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_jiumozhi: {
    key: 'boss_jiumozhi',
    src: '/src/assets/images/bosses_blackwood_shaolin_lineup_1798129805899.webp',
    crop: { x: 0.372, y: 0.02, w: 0.315, h: 0.96 },
    worldHeight: 114,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  boss_murongbo: {
    key: 'boss_murongbo',
    src: '/src/assets/images/bosses_blackwood_shaolin_lineup_1798129805899.webp',
    crop: { x: 0.695, y: 0.02, w: 0.3, h: 0.96 },
    worldHeight: 116,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
};

export interface ArticulatedSpriteSlice {
  canvas: HTMLCanvasElement;
  yFracStart: number;
  yFracEnd: number;
}

export interface PreparedWuxiaSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  slices: {
    head: ArticulatedSpriteSlice;
    torso: ArticulatedSpriteSlice;
    hem: ArticulatedSpriteSlice;
    upperHem: ArticulatedSpriteSlice;
    leftLeg: (ArticulatedSpriteSlice & { pivotXFrac: number }) | null;
    rightLeg: (ArticulatedSpriteSlice & { pivotXFrac: number }) | null;
  };
}

function makeFeatheredSlice(
  src: HTMLCanvasElement,
  yFracStart: number,
  yFracEnd: number,
  featherTop: boolean,
  featherBottom: boolean
): ArticulatedSpriteSlice {
  const w = src.width;
  const h = src.height;
  const sy = Math.max(0, Math.floor(h * yFracStart));
  const ey = Math.min(h, Math.ceil(h * yFracEnd));
  const sh = Math.max(1, ey - sy);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = sh;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(src, 0, sy, w, sh, 0, 0, w, sh);
    if (featherTop || featherBottom) {
      ctx.globalCompositeOperation = 'destination-in';
      const grad = ctx.createLinearGradient(0, 0, 0, sh);
      const topStop = featherTop ? Math.min(0.24, 12 / sh) : 0;
      const botStop = featherBottom ? Math.min(0.24, 12 / sh) : 0;
      grad.addColorStop(0, featherTop ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      if (topStop > 0) grad.addColorStop(topStop, 'rgba(0,0,0,1)');
      if (botStop > 0) grad.addColorStop(1 - botStop, 'rgba(0,0,0,1)');
      grad.addColorStop(1, featherBottom ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, sh);
    }
  }
  return { canvas: c, yFracStart: sy / h, yFracEnd: ey / h };
}

function makeFeatheredLegSlice(
  src: HTMLCanvasElement,
  yFracStart: number,
  splitX: number,
  side: 'left' | 'right',
  pivotXFrac: number
): ArticulatedSpriteSlice & { pivotXFrac: number } {
  const base = makeFeatheredSlice(src, yFracStart, 1.0, true, false);
  const c = base.canvas;
  const w = c.width;
  const h = c.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createLinearGradient(0, 0, w, 0);
    const fadePx = 3;
    if (side === 'left') {
      const solidEnd = Math.max(0, Math.min(1, (splitX - fadePx) / w));
      const cutEnd = Math.max(solidEnd, Math.min(1, (splitX + 1) / w));
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(solidEnd, 'rgba(0,0,0,1)');
      mask.addColorStop(cutEnd, 'rgba(0,0,0,0)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      const cutStart = Math.max(0, Math.min(1, (splitX - 1) / w));
      const solidStart = Math.max(cutStart, Math.min(1, (splitX + fadePx) / w));
      mask.addColorStop(0, 'rgba(0,0,0,0)');
      mask.addColorStop(cutStart, 'rgba(0,0,0,0)');
      mask.addColorStop(solidStart, 'rgba(0,0,0,1)');
      mask.addColorStop(1, 'rgba(0,0,0,1)');
    }
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  return { ...base, pivotXFrac };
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
        // Soften outer razor-cut cutout border so sprites blend into ink-wash terrain
        if (pass === 0 && data[o + 3] > 200) {
          data[o + 3] = Math.round(data[o + 3] * 0.84);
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

  // Subtle baked 2.5D volume lighting: warm top skylight + grounded lower hem ambient occlusion
  octx.save();
  octx.globalCompositeOperation = 'source-atop';
  const topLight = octx.createLinearGradient(0, 0, 0, trimH * 0.34);
  topLight.addColorStop(0, 'rgba(255, 246, 222, 0.16)');
  topLight.addColorStop(1, 'rgba(255, 246, 222, 0)');
  octx.fillStyle = topLight;
  octx.fillRect(0, 0, trimW, trimH * 0.34);

  const footShade = octx.createLinearGradient(0, trimH * 0.68, 0, trimH);
  footShade.addColorStop(0, 'rgba(14, 20, 18, 0)');
  footShade.addColorStop(0.68, 'rgba(14, 20, 18, 0.20)');
  footShade.addColorStop(1, 'rgba(10, 14, 13, 0.42)');
  octx.fillStyle = footShade;
  octx.fillRect(0, trimH * 0.68, trimW, trimH * 0.32);
  octx.restore();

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

  // Detect whether the character has two clearly separated painted boots (safe to swing independently)
  const outImg = octx.getImageData(0, 0, trimW, trimH).data;
  const legSplit = detectLegSplitFromAlpha(
    trimW,
    trimH,
    (px, py) => outImg[(py * trimW + px) * 4 + 3],
    LEG_SLICE_START_FRAC
  );

  return {
    canvas: out,
    flashCanvas: flash,
    width: trimW,
    height: trimH,
    slices: {
      head: makeFeatheredSlice(out, 0, 0.39, false, true),
      torso: makeFeatheredSlice(out, 0.27, 0.67, true, true),
      hem: makeFeatheredSlice(out, 0.56, 1.0, true, false),
      upperHem: makeFeatheredSlice(out, 0.56, 0.82, true, true),
      leftLeg: legSplit
        ? makeFeatheredLegSlice(
            out,
            legSplit.yStartFrac,
            legSplit.splitX,
            'left',
            legSplit.leftPivotXFrac
          )
        : null,
      rightLeg: legSplit
        ? makeFeatheredLegSlice(
            out,
            legSplit.yStartFrac,
            legSplit.splitX,
            'right',
            legSplit.rightPivotXFrac
          )
        : null,
    },
  };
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

let allSpritesPreloaded = false;
let sectSpritesPreloaded = false;
const SECT_SPRITE_KEYS: readonly PixelSpriteKey[] = [
  'sect_huashan',
  'sect_wudang',
  'sect_gaibang',
  'sect_emei',
];

export function preloadSectSprites(): void {
  if (sectSpritesPreloaded) return;
  sectSpritesPreloaded = true;
  for (const key of SECT_SPRITE_KEYS) {
    getPreparedWuxiaSprite(key);
  }
}

export function preloadSpritesForKeys(keys: readonly (string | undefined)[]): void {
  for (const key of keys) {
    if (key && key in WUXIA_SPRITE_ASSETS) {
      getPreparedWuxiaSprite(key as PixelSpriteKey);
    }
  }
}

export function preloadAllWuxiaSprites(): void {
  if (allSpritesPreloaded) return;
  allSpritesPreloaded = true;
  for (const key of Object.keys(WUXIA_SPRITE_ASSETS) as PixelSpriteKey[]) {
    getPreparedWuxiaSprite(key);
  }
}

const tintedSilhouetteCache = new Map<string, HTMLCanvasElement>();

function getTintedSilhouetteCanvas(
  key: PixelSpriteKey,
  prepared: PreparedWuxiaSprite,
  tintColor: string
): HTMLCanvasElement {
  const cacheKey = `${key}:${tintColor}`;
  const cached = tintedSilhouetteCache.get(cacheKey);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = prepared.width;
  off.height = prepared.height;
  const octx = off.getContext('2d');
  if (octx) {
    octx.drawImage(prepared.canvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintColor;
    octx.fillRect(0, 0, prepared.width, prepared.height);
    octx.globalCompositeOperation = 'source-over';
  }
  // Keep cache bounded in case custom mod colors vary
  if (tintedSilhouetteCache.size > 48) {
    tintedSilhouetteCache.clear();
  }
  tintedSilhouetteCache.set(cacheKey, off);
  return off;
}

export function drawWuxiaCharacterSprite(
  ctx: CanvasRenderingContext2D,
  key: PixelSpriteKey,
  options: {
    x?: number;
    y?: number;
    facingRight?: boolean;
    facingScale?: number;
    flashWhite?: boolean;
    tintColor?: string;
    scaleMult?: number;
    tilt?: number;
    skewX?: number;
    ambientTint?: string;
    ambientAlpha?: number;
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
  if (options.skewX) {
    ctx.transform(1, 0, options.skewX, 1, 0, 0);
  }
  const baseDir = spec.defaultFacesRight ? 1 : -1;
  if (typeof options.facingScale === 'number' && Number.isFinite(options.facingScale)) {
    const rawFlip = options.facingScale * baseDir;
    const sign = rawFlip >= 0 ? 1 : -1;
    const clampedMag = Math.max(0.18, Math.min(1, Math.abs(rawFlip)));
    ctx.scale(sign * clampedMag, 1);
  } else if ((options.facingRight ?? true) !== spec.defaultFacesRight) {
    ctx.scale(-1, 1);
  }
  const srcCanvas = options.tintColor
    ? getTintedSilhouetteCanvas(key, prepared, options.tintColor)
    : options.flashWhite
      ? prepared.flashCanvas
      : prepared.canvas;
  ctx.drawImage(srcCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);

  // Subtle scene-atmosphere tint pass so cutouts absorb arena lighting instead of looking pasted on
  if (!options.flashWhite && !options.tintColor && options.ambientTint && (options.ambientAlpha ?? 0) > 0.01) {
    const ambientCanvas = getTintedSilhouetteCanvas(key, prepared, options.ambientTint);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha *= options.ambientAlpha ?? 0.14;
    ctx.drawImage(ambientCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);
    ctx.restore();
  }

  ctx.restore();
  return true;
}

/**
 * Draws a grounded, diagonally projected silhouette shadow matching the exact
 * character outline (hat, cape, weapon) so actors sit physically on the floor plane.
 */
export function drawWuxiaCastShadow(
  ctx: CanvasRenderingContext2D,
  key: PixelSpriteKey,
  options: {
    x: number;
    y: number;
    facingRight?: boolean;
    facingScale?: number;
    scaleX: number;
    scaleY: number;
    skewX: number;
    alpha: number;
    shadowColor?: string;
  }
): boolean {
  const prepared = getPreparedWuxiaSprite(key);
  if (!prepared) return false;

  const spec = WUXIA_SPRITE_ASSETS[key];
  const targetH = spec.worldHeight;
  const targetW = (prepared.width / prepared.height) * targetH;
  const shadowCanvas = getTintedSilhouetteCanvas(
    key,
    prepared,
    options.shadowColor ?? '#0d1312'
  );

  ctx.save();
  ctx.translate(options.x, options.y);
  ctx.transform(1, 0, options.skewX, 1, 0, 0);
  const baseDir = spec.defaultFacesRight ? 1 : -1;
  const facingSign = (options.facingRight ?? true) ? 1 : -1;
  const sign = facingSign * baseDir >= 0 ? 1 : -1;
  ctx.scale(sign * options.scaleX, options.scaleY);
  ctx.globalAlpha *= options.alpha;
  ctx.drawImage(shadowCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);
  ctx.restore();
  return true;
}

function drawArticulatedWeapon(
  ctx: CanvasRenderingContext2D,
  kind: WeaponVisualKind,
  pivotX: number,
  pivotY: number,
  angle: number,
  scale: number,
  bladeColor: string,
  accentColor: string,
  glow: number
): void {
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Render as a sleek translucent sword-qi phantom (剑影) instead of an opaque second weapon
  const baseAlpha = Math.max(0.28, Math.min(0.88, 0.25 + glow * 0.68));
  ctx.globalAlpha *= baseAlpha;
  ctx.shadowColor = bladeColor;
  ctx.shadowBlur = 12 * Math.max(0.35, glow);

  if (kind === 'staff') {
    // Sweeping jade bamboo qi arc staff
    const staffGrad = ctx.createLinearGradient(-10, 0, 48, 0);
    staffGrad.addColorStop(0, 'rgba(83, 181, 151, 0.08)');
    staffGrad.addColorStop(0.3, bladeColor);
    staffGrad.addColorStop(1, '#f4fff6');
    ctx.fillStyle = staffGrad;
    ctx.beginPath();
    ctx.roundRect(-8, -2.2, 54, 4.4, 2.2);
    ctx.fill();
    ctx.strokeStyle = '#e8bd63';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(34, -2.5);
    ctx.lineTo(44, -2.5);
    ctx.moveTo(34, 2.5);
    ctx.lineTo(44, 2.5);
    ctx.stroke();
  } else if (kind === 'sabre') {
    // Luminous curved broadsword qi phantom
    const daoGrad = ctx.createLinearGradient(0, 0, 48, 0);
    daoGrad.addColorStop(0, 'rgba(255,255,255,0)');
    daoGrad.addColorStop(0.32, bladeColor);
    daoGrad.addColorStop(0.88, '#fffdf5');
    daoGrad.addColorStop(1, 'rgba(255,255,255,0.2)');
    ctx.fillStyle = daoGrad;
    ctx.beginPath();
    ctx.moveTo(0, -1.6);
    ctx.quadraticCurveTo(26, -5.8, 48, -1.2);
    ctx.lineTo(42, 3.4);
    ctx.quadraticCurveTo(20, 4.2, 0, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fffef8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(6, -1.8);
    ctx.quadraticCurveTo(28, -4.8, 46, -1.1);
    ctx.stroke();
  } else {
    // Tapered double-edged jian sword-qi shadow (剑影)
    const jianGrad = ctx.createLinearGradient(-4, 0, 50, 0);
    jianGrad.addColorStop(0, 'rgba(255,255,255,0)');
    jianGrad.addColorStop(0.24, bladeColor);
    jianGrad.addColorStop(0.85, '#ffffff');
    jianGrad.addColorStop(1, 'rgba(255,255,255,0.15)');
    ctx.fillStyle = jianGrad;
    ctx.beginPath();
    ctx.moveTo(-2, -1.2);
    ctx.lineTo(38, -2.0);
    ctx.lineTo(50, 0);
    ctx.lineTo(38, 2.0);
    ctx.lineTo(-2, 1.2);
    ctx.closePath();
    ctx.fill();
    // Subtle inner ridge + tassel qi hint
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(47, 0);
    ctx.stroke();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.0;
    ctx.globalAlpha *= 0.65;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-12, 3.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws an illustrated wuxia character as a live multi-part articulated rig:
 * stepping back/front cloth boots, swaying lower robe hem, leaning/twisting torso,
 * stabilized head/hat, and a dynamically swinging martial weapon.
 */
export function drawArticulatedWuxiaSprite(
  ctx: CanvasRenderingContext2D,
  key: PixelSpriteKey,
  rig: ActorRigPose,
  options: {
    facingRight: boolean;
    headFacingRight?: boolean;
    torsoFacingRight?: boolean;
    hemFacingRight?: boolean;
    turnPulse?: number;
    turnSkewX?: number;
    turnScaleX?: number;
    turnScaleY?: number;
    turnDir?: 1 | -1;
    facingScale?: number;
    flashWhite?: boolean;
    ambientTint?: string;
    ambientAlpha?: number;
    weaponKind?: WeaponVisualKind;
    bladeColor?: string;
    accentColor?: string;
  }
): boolean {
  const prepared = getPreparedWuxiaSprite(key);
  if (!prepared) return false;

  const spec = WUXIA_SPRITE_ASSETS[key];
  const targetH = spec.worldHeight;
  const targetW = (prepared.width / prepared.height) * targetH;
  const baseY = 12;
  const spriteTop = baseY - targetH * spec.anchorY;

  const baseDir = spec.defaultFacesRight ? 1 : -1;
  const signFor = (right: boolean): number => ((right ? 1 : -1) * baseDir >= 0 ? 1 : -1);

  const headRight = options.headFacingRight ?? options.facingRight;
  const torsoRight = options.torsoFacingRight ?? options.facingRight;
  const hemRight = options.hemFacingRight ?? options.facingRight;
  const turnPulse = options.turnPulse ?? 0;
  const turnSkewX = options.turnSkewX ?? 0;
  const turnScaleX = options.turnScaleX ?? 1;
  const turnScaleY = options.turnScaleY ?? 1;
  const turnDir = options.turnDir ?? (torsoRight ? 1 : -1);

  const drawSlice = (
    slice: ArticulatedSpriteSlice,
    ox: number,
    oy: number,
    tilt: number,
    skewX: number,
    sx: number,
    sy: number,
    pivotYFrac: number,
    sliceRight: boolean,
    pivotXFrac = 0.5
  ) => {
    const syWorld = spriteTop + targetH * slice.yFracStart;
    const shWorld = targetH * (slice.yFracEnd - slice.yFracStart);
    const pivotY = spriteTop + targetH * pivotYFrac;
    const localPivotX = (pivotXFrac - 0.5) * targetW;
    const sign = signFor(sliceRight);

    ctx.save();
    ctx.translate(ox + sign * localPivotX, pivotY + oy);
    if (tilt) ctx.rotate(tilt);
    if (skewX) ctx.transform(1, 0, skewX, 1, 0, 0);
    ctx.scale(sign * sx, sy);
    ctx.drawImage(
      slice.canvas,
      -targetW * 0.5 - localPivotX,
      syWorld - pivotY,
      targetW,
      shWorld
    );
    ctx.restore();
  };

  if (options.flashWhite) {
    // Crisp solid white hit-flash silhouette following torso pose
    ctx.save();
    ctx.translate(rig.torsoOffsetX, baseY + rig.torsoOffsetY);
    if (rig.torsoTilt) ctx.rotate(rig.torsoTilt);
    if (rig.torsoSkewX || turnSkewX) ctx.transform(1, 0, rig.torsoSkewX + turnSkewX, 1, 0, 0);
    ctx.scale(signFor(torsoRight) * rig.torsoScaleX * turnScaleX, rig.torsoScaleY * turnScaleY);
    ctx.drawImage(
      prepared.flashCanvas,
      -targetW * 0.5,
      -targetH * spec.anchorY,
      targetW,
      targetH
    );
    ctx.restore();
    return true;
  }

  // Subtle ink-wash pivot smear behind the shoulder/robe during quick turns (masks mirror seam organically)
  if (turnPulse > 0.08) {
    ctx.save();
    ctx.globalAlpha *= Math.min(0.32, turnPulse * 0.34);
    ctx.strokeStyle = options.accentColor ?? '#dfd5be';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.5 * turnPulse;
    ctx.beginPath();
    ctx.moveTo(turnDir * 14, -44);
    ctx.quadraticCurveTo(-turnDir * 18, -24, turnDir * 12, -2);
    ctx.stroke();
    ctx.strokeStyle = '#f8f2e4';
    ctx.lineWidth = 1.8 * turnPulse;
    ctx.beginPath();
    ctx.moveTo(turnDir * 10, -40);
    ctx.quadraticCurveTo(-turnDir * 15, -24, turnDir * 8, -6);
    ctx.stroke();
    ctx.restore();
  }

  // 1-3. Character's own painted legs/hem (ZERO extra procedural shoes!)
  const hemOx = rig.hemOffsetX - turnDir * 2.2 * turnPulse;
  if (prepared.slices.leftLeg && prepared.slices.rightLeg) {
    // Anchor leg swing directly under the hip/upper hem so feet NEVER detach from ankles
    const hipOx = hemOx * 0.72;
    const hipOy = rig.hemOffsetY * 0.55;
    const drawLeg = (
      legSlice: ArticulatedSpriteSlice & { pivotXFrac: number },
      dx: number,
      dy: number,
      tilt: number
    ) => {
      drawSlice(
        legSlice,
        hipOx + dx,
        hipOy + dy,
        tilt,
        (rig.hemSkewX + turnSkewX) * 0.35,
        turnScaleX,
        turnScaleY,
        LEG_SLICE_START_FRAC + 0.03,
        hemRight,
        legSlice.pivotXFrac
      );
    };

    if (rig.frontFootX >= rig.backFootX) {
      drawLeg(prepared.slices.rightLeg, rig.backFootX, rig.backFootY, rig.backFootTilt);
      drawLeg(prepared.slices.leftLeg, rig.frontFootX, rig.frontFootY, rig.frontFootTilt);
    } else {
      drawLeg(prepared.slices.leftLeg, rig.frontFootX, rig.frontFootY, rig.frontFootTilt);
      drawLeg(prepared.slices.rightLeg, rig.backFootX, rig.backFootY, rig.backFootTilt);
    }

    // Upper robe / waist hem drapes cleanly over the top of both swinging painted legs
    drawSlice(
      prepared.slices.upperHem,
      hemOx,
      rig.hemOffsetY,
      rig.torsoTilt * 0.35,
      rig.hemSkewX + turnSkewX * 1.15,
      turnScaleX,
      rig.hemScaleY * turnScaleY,
      0.58,
      hemRight
    );
  } else {
    // Cohesive floor-length flowing skirt/robe: never sliced vertically, sways smoothly as one piece
    drawSlice(
      prepared.slices.hem,
      hemOx,
      rig.hemOffsetY,
      rig.torsoTilt * 0.35,
      rig.hemSkewX + turnSkewX * 1.15,
      turnScaleX,
      rig.hemScaleY * turnScaleY,
      0.58,
      hemRight
    );
  }

  // 4. Twisting / leaning torso slice (pivots briskly with natural compression, never flat 0.18x)
  drawSlice(
    prepared.slices.torso,
    rig.torsoOffsetX,
    rig.torsoOffsetY,
    rig.torsoTilt - turnDir * 0.06 * turnPulse,
    rig.torsoSkewX + turnSkewX,
    rig.torsoScaleX * turnScaleX,
    rig.torsoScaleY * turnScaleY,
    0.56,
    torsoRight
  );

  // 5. Stabilized head / hat / hair slice (leads the turn immediately!)
  drawSlice(
    prepared.slices.head,
    rig.headOffsetX + turnDir * 1.8 * turnPulse,
    rig.headOffsetY,
    rig.headTilt + turnDir * 0.04 * turnPulse,
    rig.torsoSkewX * 0.3 + turnSkewX * 0.25,
    1 - 0.05 * turnPulse,
    1 + 0.03 * turnPulse,
    0.34,
    headRight
  );

  // 6. Subtle arena-matched multiply ambient shading over torso/full pose (breaks sticker brightness)
  if (options.ambientTint && (options.ambientAlpha ?? 0) > 0.01) {
    const ambientCanvas = getTintedSilhouetteCanvas(key, prepared, options.ambientTint);
    ctx.save();
    ctx.translate(rig.torsoOffsetX * 0.7, baseY + rig.torsoOffsetY * 0.7);
    if (rig.torsoTilt) ctx.rotate(rig.torsoTilt * 0.85);
    ctx.scale(signFor(torsoRight) * turnScaleX, turnScaleY);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha *= options.ambientAlpha ?? 0.14;
    ctx.drawImage(ambientCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);
    ctx.restore();
  }

  // 7. Live articulated weapon swinging cleanly with walk/run/windup/active/parry/dash
  if (rig.showWeaponOverlay) {
    drawArticulatedWeapon(
      ctx,
      options.weaponKind ?? 'sword',
      rig.weaponPivotX,
      rig.weaponPivotY,
      rig.weaponAngle,
      rig.weaponScale,
      options.bladeColor ?? '#b8e8ff',
      options.accentColor ?? '#cfa041',
      rig.weaponGlow
    );
  }

  return true;
}

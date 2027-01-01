import { ActorRigPose, WeaponVisualKind } from './actorRig';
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
    src: '/src/assets/images/hero_huashan_painterly_1798691495976.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 86,
    anchorY: 0.88,
    defaultFacesRight: false,
  },
  sect_wudang: {
    key: 'sect_wudang',
    src: '/src/assets/images/hero_wudang_painterly_1798691495556.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 86,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  sect_gaibang: {
    key: 'sect_gaibang',
    src: '/src/assets/images/hero_gaibang_painterly_1798691496099.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 86,
    anchorY: 0.88,
    defaultFacesRight: false,
  },
  sect_emei: {
    key: 'sect_emei',
    src: '/src/assets/images/hero_emei_painterly_1798691497683.webp',
    crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
    worldHeight: 88,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_bandit: {
    key: 'enemy_bandit',
    src: '/src/assets/images/enemies_ukiyoe_lineup_1798691497103.webp',
    crop: { x: 0.02, y: 0.02, w: 0.31, h: 0.96 },
    worldHeight: 80,
    anchorY: 0.88,
    defaultFacesRight: false,
  },
  enemy_assassin: {
    key: 'enemy_assassin',
    src: '/src/assets/images/enemies_ukiyoe_lineup_1798691497103.webp',
    crop: { x: 0.34, y: 0.02, w: 0.30, h: 0.96 },
    worldHeight: 80,
    anchorY: 0.88,
    defaultFacesRight: true,
  },
  enemy_charger: {
    key: 'enemy_charger',
    src: '/src/assets/images/enemies_ukiyoe_lineup_1798691497103.webp',
    crop: { x: 0.65, y: 0.02, w: 0.34, h: 0.96 },
    worldHeight: 92,
    anchorY: 0.88,
    defaultFacesRight: false,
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
    img.decoding = 'async';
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

  // Crisp >2.5x supersampling at 260px max side (~53% fewer pixels to flood-fill & blit)
  const maxDim = 260;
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

    if (x > 0) {
      const ni = idx - 1;
      if (!visited[ni]) {
        visited[ni] = 1;
        const o = ni * 4;
        if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
          removed[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }
    if (x + 1 < w) {
      const ni = idx + 1;
      if (!visited[ni]) {
        visited[ni] = 1;
        const o = ni * 4;
        if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
          removed[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }
    if (y > 0) {
      const ni = idx - w;
      if (!visited[ni]) {
        visited[ni] = 1;
        const o = ni * 4;
        if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
          removed[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }
    if (y + 1 < h) {
      const ni = idx + w;
      if (!visited[ni]) {
        visited[ni] = 1;
        const o = ni * 4;
        if (isOuterChromaGreen(data[o], data[o + 1], data[o + 2])) {
          removed[ni] = 1;
          queue[tail++] = ni;
        }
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

  // Subtle baked 2.5D volume lighting: warm washi top skylight + indigo ink ground occlusion
  octx.save();
  octx.globalCompositeOperation = 'source-atop';
  const topLight = octx.createLinearGradient(0, 0, 0, trimH * 0.34);
  topLight.addColorStop(0, 'rgba(242, 232, 213, 0.14)');
  topLight.addColorStop(1, 'rgba(242, 232, 213, 0)');
  octx.fillStyle = topLight;
  octx.fillRect(0, 0, trimW, trimH * 0.34);

  const footShade = octx.createLinearGradient(0, trimH * 0.68, 0, trimH);
  footShade.addColorStop(0, 'rgba(18, 36, 58, 0)');
  footShade.addColorStop(0.68, 'rgba(18, 36, 58, 0.22)');
  footShade.addColorStop(1, 'rgba(12, 22, 36, 0.42)');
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

  return {
    canvas: out,
    flashCanvas: flash,
    width: trimW,
    height: trimH,
  };
}

interface PendingExtractionJob {
  key: PixelSpriteKey;
  img: HTMLImageElement;
  spec: SpriteAssetSpec;
}

const extractionQueue: PendingExtractionJob[] = [];
let extractionScheduled = false;

function flushNextExtraction(): void {
  extractionScheduled = false;
  const job = extractionQueue.shift();
  if (job) {
    const prepared = extractTransparentSprite(job.img, job.spec);
    if (prepared) {
      processedSpriteCache.set(job.key, prepared);
      for (const listener of spriteLoadListeners) {
        listener();
      }
    }
  }
  if (extractionQueue.length > 0 && !extractionScheduled) {
    extractionScheduled = true;
    const schedule =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame
        : (cb: () => void) => setTimeout(cb, 0);
    schedule(() => flushNextExtraction());
  }
}

function enqueueSpriteExtraction(
  key: PixelSpriteKey,
  img: HTMLImageElement,
  spec: SpriteAssetSpec
): void {
  extractionQueue.push({ key, img, spec });
  if (!extractionScheduled) {
    extractionScheduled = true;
    const schedule =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame
        : (cb: () => void) => setTimeout(cb, 0);
    schedule(() => flushNextExtraction());
  }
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
    enqueueSpriteExtraction(key, img, spec);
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

  // Subtle scene-atmosphere tint pass so cutouts absorb arena lighting without slow multiply readback
  if (!options.flashWhite && !options.tintColor && options.ambientTint && (options.ambientAlpha ?? 0) > 0.01) {
    const ambientCanvas = getTintedSilhouetteCanvas(key, prepared, options.ambientTint);
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * Math.min(0.11, (options.ambientAlpha ?? 0.14) * 0.42);
    ctx.drawImage(ambientCanvas, -targetW * 0.5, -targetH * spec.anchorY, targetW, targetH);
    ctx.globalAlpha = prevAlpha;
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

  // Render as a sleek translucent sword-qi phantom (剑影) with zero-blur multi-pass glow
  const baseAlpha = Math.max(0.28, Math.min(0.88, 0.25 + glow * 0.68));
  ctx.globalAlpha *= baseAlpha;

  if (kind === 'staff') {
    ctx.fillStyle = bladeColor;
    ctx.globalAlpha = baseAlpha * 0.28;
    ctx.beginPath();
    ctx.roundRect(-10, -4.5, 58, 9, 4.5);
    ctx.fill();

    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = '#e7faee';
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
    ctx.fillStyle = bladeColor;
    ctx.globalAlpha = baseAlpha * 0.28;
    ctx.beginPath();
    ctx.moveTo(-2, -3.5);
    ctx.quadraticCurveTo(26, -8.5, 50, -1.8);
    ctx.lineTo(43, 5.5);
    ctx.quadraticCurveTo(20, 6.2, -2, 3.6);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.moveTo(0, -1.6);
    ctx.quadraticCurveTo(26, -5.8, 48, -1.2);
    ctx.lineTo(42, 3.4);
    ctx.quadraticCurveTo(20, 4.2, 0, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = bladeColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, -1.8);
    ctx.quadraticCurveTo(28, -4.8, 46, -1.1);
    ctx.stroke();
  } else {
    // Soft outer sword-qi aura (replaces expensive Gaussian shadowBlur)
    ctx.fillStyle = bladeColor;
    ctx.globalAlpha = baseAlpha * 0.26;
    ctx.beginPath();
    ctx.moveTo(-4, -3.2);
    ctx.lineTo(39, -4.2);
    ctx.lineTo(54, 0);
    ctx.lineTo(39, 4.2);
    ctx.lineTo(-4, 3.2);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = bladeColor;
    ctx.beginPath();
    ctx.moveTo(-2, -1.3);
    ctx.lineTo(38, -2.1);
    ctx.lineTo(50, 0);
    ctx.lineTo(38, 2.1);
    ctx.lineTo(-2, 1.3);
    ctx.closePath();
    ctx.fill();

    // Sharp white steel inner ridge + tassel qi hint
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.0;
    ctx.globalAlpha = baseAlpha * 0.65;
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

  const baseDir = spec.defaultFacesRight ? 1 : -1;
  const torsoRight = options.torsoFacingRight ?? options.facingRight;
  const sign = (torsoRight ? 1 : -1) * baseDir >= 0 ? 1 : -1;
  const turnPulse = options.turnPulse ?? 0;
  const turnSkewX = options.turnSkewX ?? 0;
  const turnScaleX = options.turnScaleX ?? 1;
  const turnScaleY = options.turnScaleY ?? 1;
  const turnDir = options.turnDir ?? (torsoRight ? 1 : -1);

  // Unified ground-anchored body transform: keeps head, robe, limbs, and held weapon
  // perfectly intact with zero overlapping slice seams or double-image sword ghosting.
  const bodyOffsetX = rig.torsoOffsetX * 0.52;
  const bodyOffsetY = rig.torsoOffsetY * 0.85;
  const bodyTilt = rig.torsoTilt * 0.72 - turnDir * 0.04 * turnPulse;
  const bodySkewX = rig.torsoSkewX * 0.52 + rig.hemSkewX * 0.28 + turnSkewX * 0.85;
  const bodyScaleX = sign * rig.torsoScaleX * turnScaleX;
  const bodyScaleY = rig.torsoScaleY * turnScaleY;

  if (options.flashWhite) {
    ctx.save();
    ctx.translate(bodyOffsetX, baseY + bodyOffsetY);
    if (bodyTilt) ctx.rotate(bodyTilt);
    if (bodySkewX) ctx.transform(1, 0, bodySkewX, 1, 0, 0);
    ctx.scale(bodyScaleX, bodyScaleY);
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

  // Subtle ink-wash pivot smear behind the shoulder/robe during quick turns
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

  // Single cohesive character sprite + pixel-locked ambient tint pass
  ctx.save();
  ctx.translate(bodyOffsetX, baseY + bodyOffsetY);
  if (bodyTilt) ctx.rotate(bodyTilt);
  if (bodySkewX) ctx.transform(1, 0, bodySkewX, 1, 0, 0);
  ctx.scale(bodyScaleX, bodyScaleY);
  ctx.drawImage(
    prepared.canvas,
    -targetW * 0.5,
    -targetH * spec.anchorY,
    targetW,
    targetH
  );
  if (options.ambientTint && (options.ambientAlpha ?? 0) > 0.01) {
    const ambientCanvas = getTintedSilhouetteCanvas(key, prepared, options.ambientTint);
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * Math.min(0.11, (options.ambientAlpha ?? 0.14) * 0.42);
    ctx.drawImage(
      ambientCanvas,
      -targetW * 0.5,
      -targetH * spec.anchorY,
      targetW,
      targetH
    );
    ctx.globalAlpha = prevAlpha;
  }
  ctx.restore();

  // Live articulated weapon qi-blade phantom during active combat/dash moves only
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

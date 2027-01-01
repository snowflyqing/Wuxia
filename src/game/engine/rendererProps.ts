import { RARITY_META } from '../data/equipment';
import { ArenaTheme, BreakableProp, LootDrop } from '../types';

const radialGlowCache = new Map<string, HTMLCanvasElement>();
const bakedPropCache = new Map<string, { canvas: HTMLCanvasElement; ox: number; oy: number }>();
const lootBeamCache = new Map<string, HTMLCanvasElement>();

function getBakedPropSprite(
  cacheKey: string,
  w: number,
  h: number,
  ox: number,
  oy: number,
  painter: (pctx: CanvasRenderingContext2D) => void
): { canvas: HTMLCanvasElement; ox: number; oy: number } {
  const existing = bakedPropCache.get(cacheKey);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const pctx = c.getContext('2d');
  if (pctx) {
    pctx.save();
    pctx.translate(ox, oy);
    painter(pctx);
    pctx.restore();
  }
  if (bakedPropCache.size > 64) {
    bakedPropCache.clear();
  }
  const entry = { canvas: c, ox, oy };
  bakedPropCache.set(cacheKey, entry);
  return entry;
}

function getLootBeamSprite(
  mainColor: string,
  beamH: number,
  outerHalfW: number,
  coreHalfW: number,
  hasInnerCore: boolean,
  isImmortal: boolean
): HTMLCanvasElement {
  const key = `${mainColor}:${beamH}:${outerHalfW}:${coreHalfW}:${hasInnerCore ? 1 : 0}:${isImmortal ? 1 : 0}`;
  const existing = lootBeamCache.get(key);
  if (existing) return existing;

  const w = Math.ceil(outerHalfW * 2 + 2);
  const h = Math.ceil(beamH + 2);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const bctx = c.getContext('2d');
  if (bctx) {
    const cx = w * 0.5;
    const grad = bctx.createLinearGradient(0, h, 0, h - beamH);
    grad.addColorStop(0, mainColor);
    grad.addColorStop(0.55, mainColor);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    bctx.fillStyle = grad;
    bctx.fillRect(cx - outerHalfW, h - beamH, outerHalfW * 2, beamH);

    if (hasInnerCore) {
      const coreH = beamH * 0.92;
      const coreGrad = bctx.createLinearGradient(0, h, 0, h - coreH);
      coreGrad.addColorStop(0, isImmortal ? '#ffe6a3' : '#fff6d1');
      coreGrad.addColorStop(0.45, isImmortal ? '#ff9485' : mainColor);
      coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
      bctx.globalAlpha = 0.85;
      bctx.fillStyle = coreGrad;
      bctx.fillRect(cx - coreHalfW, h - coreH, coreHalfW * 2, coreH);
    }
  }
  if (lootBeamCache.size > 48) {
    lootBeamCache.clear();
  }
  lootBeamCache.set(key, c);
  return c;
}

export function getRadialGlowSprite(
  cacheKey: string,
  size: number,
  stops: ReadonlyArray<readonly [number, string]>
): HTMLCanvasElement {
  const existing = radialGlowCache.get(cacheKey);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const half = size * 0.5;
    const grad = gctx.createRadialGradient(half, half, size * 0.04, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  radialGlowCache.set(cacheKey, c);
  return c;
}

export function drawLootDrops(
  ctx: CanvasRenderingContext2D,
  drops: LootDrop[],
  time: number
): void {
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const bob = d.z + Math.sin(time * 4.5 + d.bobPhase) * 3.5;
    const isEquip = d.kind === 'equipment' && d.item;
    const isFrag = d.kind === 'manual_fragment' && d.fragmentInfo;
    const isMat = d.kind === 'material' && d.materialInfo;
    const rarity = isEquip ? RARITY_META[d.item!.rarity] : null;
    const mainColor =
      d.kind === 'elixir'
        ? '#53b597'
        : d.kind === 'silver'
          ? '#e8bd63'
          : isFrag
            ? '#f5d061'
            : isMat
              ? d.materialInfo!.color
              : rarity!.color;

    ctx.save();
    ctx.translate(d.x, d.y);

    // Ground shadow stays on the floor while item bounces above
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical rarity glow beam for rare/epic/legendary/immortal equipment, materials, or manual fragments
    if (
      (isEquip && d.item!.rarity !== 'common') ||
      (isMat && d.materialInfo!.rarity !== 'common') ||
      isFrag
    ) {
      const matRarity = isMat ? d.materialInfo!.rarity : null;
      const isImmortalDrop = isEquip && d.item!.rarity === 'immortal';
      const isLegendOrFrag =
        isFrag ||
        (isEquip && d.item!.rarity === 'legendary') ||
        matRarity === 'legendary';
      const isEpicDrop =
        (isEquip && d.item!.rarity === 'epic') || matRarity === 'epic';

      const beamH = isImmortalDrop
        ? 138
        : isFrag
          ? 104
          : isLegendOrFrag
            ? 92
            : isEpicDrop
              ? 62
              : 38;
      const outerHalfW = isImmortalDrop ? 16 : isLegendOrFrag ? 12 : isEpicDrop ? 9 : 7;
      const coreHalfW = isImmortalDrop ? 4.5 : isLegendOrFrag ? 3.2 : 2.2;
      const shimmer = 0.88 + Math.sin(time * 5.2 + d.bobPhase) * 0.12;
      const beamSprite = getLootBeamSprite(
        mainColor,
        beamH,
        outerHalfW,
        coreHalfW,
        Boolean(isImmortalDrop || isLegendOrFrag),
        Boolean(isImmortalDrop)
      );

      ctx.save();
      ctx.globalAlpha = (isImmortalDrop ? 0.76 : isLegendOrFrag ? 0.62 : isEpicDrop ? 0.44 : 0.34) * shimmer;
      ctx.drawImage(beamSprite, -beamSprite.width * 0.5, -bob - beamSprite.height);

      // Subtle rising spark motes inside the pillar
      if (isImmortalDrop || isLegendOrFrag) {
        const moteCount = isImmortalDrop ? 5 : 3;
        for (let m = 0; m < moteCount; m++) {
          const cycle = ((time * (0.75 + m * 0.14) + d.bobPhase * 0.3 + m / moteCount) % 1);
          const my = -bob - 8 - cycle * (beamH * 0.82);
          const mx = Math.sin(cycle * Math.PI * 2 + m * 1.9 + time * 1.6) * (outerHalfW * 0.58);
          const mr = (isImmortalDrop ? 2.4 : 1.9) * (1 - cycle * 0.65);
          ctx.globalAlpha = (1 - cycle) * 0.9;
          ctx.fillStyle = isImmortalDrop && m % 2 === 0 ? '#ffe082' : '#fff7dc';
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Secondary expanding ground ripple for immortal & legendary drops
      if (isImmortalDrop || isLegendOrFrag) {
        const ripple = ((time * (isImmortalDrop ? 1.15 : 0.85) + d.bobPhase) % 1);
        ctx.save();
        ctx.strokeStyle = isImmortalDrop ? '#ffdf88' : mainColor;
        ctx.globalAlpha = (1 - ripple) * (isImmortalDrop ? 0.72 : 0.48);
        ctx.lineWidth = isImmortalDrop ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 14 + ripple * (isImmortalDrop ? 28 : 20), 7 + ripple * (isImmortalDrop ? 13 : 9), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Soft halo ring on ground
    ctx.strokeStyle = mainColor;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 4, 14 + Math.sin(time * 5 + d.bobPhase) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Item icon shape
    ctx.translate(0, -bob - 6);
    if (d.kind === 'silver') {
      // Sycee ingot shape
      ctx.fillStyle = '#e8bd63';
      ctx.strokeStyle = '#3b2b10';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(10, -2);
      ctx.lineTo(7, 6);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      ctx.ellipse(0, -2, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'elixir') {
      // Jade gourd medicine bottle
      ctx.fillStyle = '#3c8c74';
      ctx.strokeStyle = '#121817';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b9382c';
      ctx.fillRect(-3, -11, 6, 3);
    } else if (isFrag) {
      // Supreme manual fragment scroll emblem
      ctx.fillStyle = '#2b2010';
      ctx.strokeStyle = '#f5d061';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-12, -12, 24, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe699';
      ctx.font = 'bold 12px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(`卷${d.fragmentInfo!.fragmentIndex}`, 0, 4);
    } else if (isMat) {
      // Forging ore diamond emblem
      ctx.fillStyle = d.materialInfo!.bg;
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mainColor;
      ctx.font = 'bold 10px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.materialInfo!.short, 0, 3.5);
    } else {
      // Equipment bundle / scroll emblem
      ctx.fillStyle = rarity!.bg;
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mainColor;
      ctx.font = 'bold 11px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        d.item!.slot === 'weapon' ? '兵' : d.item!.slot === 'armor' ? '甲' : '佩',
        0,
        4
      );
    }

    // Floating crisp name tag above equipment and material drops
    if (isEquip || isMat) {
      const label = isMat
        ? `${d.materialInfo!.name}${d.materialInfo!.count > 1 ? `×${d.materialInfo!.count}` : ''}`
        : d.item!.name;
      ctx.font = 'bold 11px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(12, 18, 17, 0.92)';
      ctx.lineWidth = 3;
      ctx.strokeText(label, 0, -16);
      ctx.fillStyle = mainColor;
      ctx.fillText(label, 0, -16);
    }

    ctx.restore();
  }
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ArenaTheme['obstacles'][number],
  arena: ArenaTheme,
  time: number
): void {
  ctx.save();
  ctx.translate(obs.x, obs.y);

  // Soft radial ambient occlusion + directional cast shadow (bottom-left away from upper-right sunlight)
  const aoGlow = getRadialGlowSprite('prop_ao', 128, [
    [0, 'rgba(6, 10, 10, 0.56)'],
    [0.52, 'rgba(8, 12, 12, 0.28)'],
    [1, 'rgba(8, 12, 12, 0)'],
  ]);
  ctx.drawImage(
    aoGlow,
    -obs.radius * 1.48 - 4,
    -obs.radius * 0.85 + 8,
    obs.radius * 2.96,
    obs.radius * 1.85
  );

  if (obs.kind === 'pillar') {
    const bw = Math.ceil(obs.radius * 2.6 + 16);
    const bh = Math.ceil(obs.radius * 2.2 + 54);
    const ox = Math.floor(bw * 0.5);
    const oy = Math.floor(bh * 0.68);
    const baked = getBakedPropSprite(`pillar:${arena.id}:${obs.radius}`, bw, bh, ox, oy, (pctx) => {
      const isCrimsonHall = arena.id === 'juxian_hall';
      const isSummit = arena.id === 'bright_summit';
      const isBlackWood = arena.id === 'black_wood_cliff';
      const isShaolin = arena.id === 'shaolin_pavilion';

      const drawOctagon = (cx: number, cy: number, rx: number, ry: number) => {
        pctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + Math.PI / 8;
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a) * ry;
          if (k === 0) pctx.moveTo(px, py);
          else pctx.lineTo(px, py);
        }
        pctx.closePath();
      };

      const plinthTop = isCrimsonHall
        ? '#6e4738'
        : isSummit
          ? '#58626b'
          : isBlackWood
            ? '#523447'
            : isShaolin
              ? '#70583b'
              : '#6c7a74';
      const plinthSide = isCrimsonHall
        ? '#351f1a'
        : isSummit
          ? '#262d33'
          : isBlackWood
            ? '#241422'
            : isShaolin
              ? '#332617'
              : '#2c3633';
      const pillarLight = isCrimsonHall
        ? '#9c4034'
        : isSummit
          ? '#68747d'
          : isBlackWood
            ? '#752b44'
            : isShaolin
              ? '#967442'
              : '#8a9891';
      const pillarMid = isCrimsonHall
        ? '#6e2822'
        : isSummit
          ? '#3f4a54'
          : isBlackWood
            ? '#4a1a2e'
            : isShaolin
              ? '#5c4427'
              : '#55635e';
      const pillarDark = isCrimsonHall
        ? '#3a1412'
        : isSummit
          ? '#222930'
          : isBlackWood
            ? '#240c18'
            : isShaolin
              ? '#2e2112'
              : '#2c3633';

      const baseGrad = pctx.createLinearGradient(obs.radius, -10, -obs.radius, 12);
      baseGrad.addColorStop(0, plinthTop);
      baseGrad.addColorStop(1, plinthSide);
      pctx.fillStyle = baseGrad;
      pctx.strokeStyle = 'rgba(18, 22, 20, 0.48)';
      pctx.lineWidth = 1.25;
      drawOctagon(0, 4, obs.radius * 1.04, obs.radius * 0.78);
      pctx.fill();
      pctx.stroke();

      pctx.strokeStyle = 'rgba(232, 226, 202, 0.28)';
      pctx.lineWidth = 1.1;
      drawOctagon(0, 2, obs.radius * 0.86, obs.radius * 0.64);
      pctx.stroke();

      const shaftW = obs.radius * 1.32;
      const shaftH = 26;
      const shaftGrad = pctx.createLinearGradient(-shaftW * 0.5, 0, shaftW * 0.5, 0);
      shaftGrad.addColorStop(0, pillarDark);
      shaftGrad.addColorStop(0.55, pillarMid);
      shaftGrad.addColorStop(1, pillarLight);
      pctx.fillStyle = shaftGrad;
      pctx.strokeStyle = 'rgba(16, 20, 18, 0.46)';
      pctx.lineWidth = 1.2;
      pctx.beginPath();
      pctx.roundRect(-shaftW * 0.5, -shaftH + 2, shaftW, shaftH, [3, 3, 7, 7]);
      pctx.fill();
      pctx.stroke();

      pctx.strokeStyle = 'rgba(14, 18, 16, 0.26)';
      pctx.lineWidth = 1;
      for (const fx of [-0.32, -0.1, 0.14, 0.34]) {
        pctx.beginPath();
        pctx.moveTo(shaftW * fx, -shaftH + 5);
        pctx.lineTo(shaftW * fx, -1);
        pctx.stroke();
      }

      pctx.strokeStyle = 'rgba(240, 232, 204, 0.22)';
      pctx.lineWidth = 1.6;
      pctx.beginPath();
      pctx.moveTo(shaftW * 0.42, -shaftH + 5);
      pctx.lineTo(shaftW * 0.42, -2);
      pctx.stroke();

      pctx.strokeStyle =
        isCrimsonHall || isSummit || isShaolin
          ? 'rgba(232, 189, 99, 0.62)'
          : isBlackWood
            ? 'rgba(230, 86, 114, 0.58)'
            : 'rgba(207, 178, 112, 0.42)';
      pctx.lineWidth = 1.6;
      pctx.beginPath();
      pctx.moveTo(-shaftW * 0.48, -9);
      pctx.quadraticCurveTo(0, -4, shaftW * 0.48, -9);
      pctx.stroke();

      const capGrad = pctx.createLinearGradient(obs.radius * 0.7, -34, -obs.radius * 0.7, -14);
      capGrad.addColorStop(0, pillarLight);
      capGrad.addColorStop(1, pillarMid);
      pctx.fillStyle = capGrad;
      pctx.strokeStyle = 'rgba(16, 20, 18, 0.46)';
      pctx.lineWidth = 1.2;
      drawOctagon(0, -shaftH, obs.radius * 0.86, obs.radius * 0.6);
      pctx.fill();
      pctx.stroke();

      pctx.fillStyle = 'rgba(244, 236, 210, 0.08)';
      drawOctagon(2, -shaftH - 1, obs.radius * 0.72, obs.radius * 0.49);
      pctx.fill();
      pctx.strokeStyle =
        isCrimsonHall || isSummit || isShaolin
          ? 'rgba(232, 189, 99, 0.48)'
          : isBlackWood
            ? 'rgba(230, 86, 114, 0.48)'
            : 'rgba(22, 28, 26, 0.32)';
      pctx.lineWidth = 1.1;
      drawOctagon(0, -shaftH, obs.radius * 0.56, obs.radius * 0.39);
      pctx.stroke();

      pctx.strokeStyle = 'rgba(18, 22, 20, 0.32)';
      pctx.lineWidth = 0.9;
      pctx.beginPath();
      pctx.moveTo(-obs.radius * 0.42, -shaftH - 2);
      pctx.lineTo(-obs.radius * 0.14, -shaftH + 4);
      pctx.lineTo(obs.radius * 0.08, -shaftH + 1);
      pctx.stroke();

      if (!isCrimsonHall && !isSummit && !isBlackWood && !isShaolin) {
        pctx.fillStyle = 'rgba(92, 122, 78, 0.38)';
        pctx.beginPath();
        pctx.ellipse(-obs.radius * 0.48, 5, 9, 4.2, -0.25, 0, Math.PI * 2);
        pctx.ellipse(obs.radius * 0.34, 8, 6.5, 2.8, 0.2, 0, Math.PI * 2);
        pctx.fill();
      }
    });
    ctx.drawImage(baked.canvas, -baked.ox, -baked.oy);
  } else if (obs.kind === 'brazier') {
    const flicker = 0.88 + Math.sin(time * 9 + obs.x * 0.1) * 0.12;
    const r = 132 * flicker;
    const glow = getRadialGlowSprite('brazier_fire_soft', 256, [
      [0, 'rgba(255, 208, 112, 0.44)'],
      [0.42, 'rgba(232, 116, 46, 0.19)'],
      [0.75, 'rgba(180, 62, 24, 0.06)'],
      [1, 'rgba(224, 96, 38, 0)'],
    ]);
    ctx.drawImage(glow, -r, -8 - r, r * 2, r * 2);

    const bw = Math.ceil(obs.radius * 2.4 + 12);
    const bh = Math.ceil(obs.radius * 2 + 16);
    const ox = Math.floor(bw * 0.5);
    const oy = Math.floor(bh * 0.55);
    const bowl = getBakedPropSprite(`brazier_bowl:${obs.radius}`, bw, bh, ox, oy, (pctx) => {
      const bowlGrad = pctx.createRadialGradient(
        obs.radius * 0.25,
        -obs.radius * 0.3,
        4,
        0,
        0,
        obs.radius
      );
      bowlGrad.addColorStop(0, '#6e5638');
      bowlGrad.addColorStop(1, '#261d14');
      pctx.fillStyle = bowlGrad;
      pctx.strokeStyle = 'rgba(16, 12, 9, 0.48)';
      pctx.lineWidth = 1.3;
      pctx.beginPath();
      pctx.ellipse(0, 0, obs.radius, obs.radius * 0.78, 0, 0, Math.PI * 2);
      pctx.fill();
      pctx.stroke();

      pctx.strokeStyle = 'rgba(224, 178, 86, 0.72)';
      pctx.lineWidth = 1.8;
      pctx.beginPath();
      pctx.ellipse(0, -4, obs.radius * 0.82, obs.radius * 0.62, 0, 0, Math.PI * 2);
      pctx.stroke();

      pctx.fillStyle = '#c8421f';
      pctx.beginPath();
      pctx.ellipse(0, -5, obs.radius * 0.6, obs.radius * 0.44, 0, 0, Math.PI * 2);
      pctx.fill();
    });
    ctx.drawImage(bowl.canvas, -bowl.ox, -bowl.oy);

    const sway = Math.sin(time * 12 + obs.y) * 3.5;
    ctx.fillStyle = '#f8a538';
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.42, -5);
    ctx.quadraticCurveTo(-5 + sway, -obs.radius - 16 * flicker, sway, -obs.radius - 20 * flicker);
    ctx.quadraticCurveTo(9 + sway, -obs.radius - 10 * flicker, obs.radius * 0.42, -5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(sway * 0.3, -11, obs.radius * 0.25, obs.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'lantern') {
    const flicker = 0.92 + Math.sin(time * 5.2 + obs.x) * 0.08;
    const rOuter = 148 * flicker;
    const lanternGlow = getRadialGlowSprite('lantern_warm_soft', 256, [
      [0, 'rgba(255, 224, 146, 0.48)'],
      [0.34, 'rgba(255, 176, 76, 0.22)'],
      [0.68, 'rgba(224, 128, 42, 0.07)'],
      [1, 'rgba(224, 128, 42, 0)'],
    ]);
    ctx.drawImage(lanternGlow, -rOuter, -18 - rOuter, rOuter * 2, rOuter * 2);

    const lw = Math.ceil(obs.radius * 2.6 + 16);
    const lh = 72;
    const ox = Math.floor(lw * 0.5);
    const oy = 56;
    const lanternBody = getBakedPropSprite(`lantern_body:${obs.radius}`, lw, lh, ox, oy, (pctx) => {
      const lBaseGrad = pctx.createLinearGradient(obs.radius * 0.6, -2, -obs.radius * 0.6, 10);
      lBaseGrad.addColorStop(0, '#626c64');
      lBaseGrad.addColorStop(1, '#363f3b');
      pctx.fillStyle = lBaseGrad;
      pctx.strokeStyle = 'rgba(18, 22, 20, 0.45)';
      pctx.lineWidth = 1.15;
      pctx.beginPath();
      pctx.roundRect(-obs.radius * 0.62, -2, obs.radius * 1.24, 12, 3);
      pctx.fill();
      pctx.stroke();

      const postGrad = pctx.createLinearGradient(0, -15, 0, -2);
      postGrad.addColorStop(0, '#8d7a58');
      postGrad.addColorStop(0.55, '#59635d');
      postGrad.addColorStop(1, '#434d48');
      pctx.fillStyle = postGrad;
      pctx.beginPath();
      pctx.roundRect(-obs.radius * 0.34, -15, obs.radius * 0.68, 14, 2);
      pctx.fill();
      pctx.stroke();

      const coreGrad = pctx.createRadialGradient(0, -24, 2, 0, -24, obs.radius * 0.62);
      coreGrad.addColorStop(0, '#fff9de');
      coreGrad.addColorStop(0.55, '#f6be58');
      coreGrad.addColorStop(1, '#be6a24');
      pctx.fillStyle = coreGrad;
      pctx.beginPath();
      pctx.roundRect(-obs.radius * 0.48, -33, obs.radius * 0.96, 19, 2);
      pctx.fill();
      pctx.strokeStyle = 'rgba(64, 42, 22, 0.56)';
      pctx.lineWidth = 1.05;
      pctx.stroke();
      pctx.beginPath();
      pctx.moveTo(-obs.radius * 0.16, -33);
      pctx.lineTo(-obs.radius * 0.16, -14);
      pctx.moveTo(obs.radius * 0.16, -33);
      pctx.lineTo(obs.radius * 0.16, -14);
      pctx.stroke();

      const roofGrad = pctx.createLinearGradient(obs.radius, -46, -obs.radius, -30);
      roofGrad.addColorStop(0, '#727c72');
      roofGrad.addColorStop(0.7, '#454f4a');
      roofGrad.addColorStop(1, '#2d3632');
      pctx.fillStyle = roofGrad;
      pctx.strokeStyle = 'rgba(18, 22, 20, 0.46)';
      pctx.lineWidth = 1.2;
      pctx.beginPath();
      pctx.moveTo(-obs.radius * 1.15, -31);
      pctx.quadraticCurveTo(-obs.radius * 0.42, -37, 0, -45);
      pctx.quadraticCurveTo(obs.radius * 0.42, -37, obs.radius * 1.15, -31);
      pctx.lineTo(obs.radius * 0.72, -31);
      pctx.lineTo(-obs.radius * 0.72, -31);
      pctx.closePath();
      pctx.fill();
      pctx.stroke();

      pctx.strokeStyle = 'rgba(255, 210, 128, 0.55)';
      pctx.lineWidth = 1.1;
      pctx.beginPath();
      pctx.moveTo(-obs.radius * 0.72, -31.5);
      pctx.lineTo(obs.radius * 0.72, -31.5);
      pctx.stroke();

      pctx.fillStyle = '#758077';
      pctx.strokeStyle = 'rgba(18, 22, 20, 0.44)';
      pctx.lineWidth = 1;
      pctx.beginPath();
      pctx.arc(0, -46, 3.6, 0, Math.PI * 2);
      pctx.fill();
      pctx.stroke();
    });
    ctx.drawImage(lanternBody.canvas, -lanternBody.ox, -lanternBody.oy);
  } else if (obs.kind === 'pine') {
    const isBlossom = arena.id === 'peach_blossom';
    ctx.fillStyle = '#473328';
    ctx.strokeStyle = 'rgba(18, 12, 10, 0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, obs.radius * 0.5, obs.radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sway = Math.sin(time * 1.5 + obs.x * 0.02) * 3.0;
    const pineCanopy = getBakedPropSprite(
      `pine_canopy:${isBlossom ? 'blossom' : 'pine'}`,
      116,
      96,
      58,
      62,
      (pctx) => {
        const canopy = isBlossom
          ? ([
              [-16, -13, 25, '#a84f68', '#e88ca6'],
              [17, -11, 23, '#c46884', '#f7b2c6'],
              [0, -25, 29, '#de8aa2', '#ffdbe5'],
            ] as const)
          : ([
              [-14, -14, 24, '#1e332a', '#3c634e'],
              [16, -12, 22, '#233d32', '#47735a'],
              [0, -24, 27, '#29493b', '#568568'],
            ] as const);
        for (const [cx, cy, cr, darkCol, lightCol] of canopy) {
          const cg = pctx.createRadialGradient(cx + cr * 0.25, cy - cr * 0.25, 3, cx, cy, cr);
          cg.addColorStop(0, lightCol);
          cg.addColorStop(1, darkCol);
          pctx.fillStyle = cg;
          pctx.strokeStyle = isBlossom ? 'rgba(64, 28, 38, 0.45)' : 'rgba(16, 26, 22, 0.45)';
          pctx.lineWidth = 1.4;
          pctx.beginPath();
          pctx.arc(cx, cy, cr, 0, Math.PI * 2);
          pctx.fill();
          pctx.stroke();
        }
      }
    );
    ctx.drawImage(pineCanopy.canvas, -pineCanopy.ox + sway, -pineCanopy.oy);
  } else {
    const rw = Math.ceil(obs.radius * 2.4 + 10);
    const rh = Math.ceil(obs.radius * 2.2 + 10);
    const ox = Math.floor(rw * 0.5);
    const oy = Math.floor(rh * 0.52);
    const rock = getBakedPropSprite(`rock:${obs.radius}`, rw, rh, ox, oy, (pctx) => {
      const rockGrad = pctx.createLinearGradient(obs.radius, -obs.radius, -obs.radius, obs.radius);
      rockGrad.addColorStop(0, '#788279');
      rockGrad.addColorStop(0.55, '#4c5754');
      rockGrad.addColorStop(1, '#262e2c');
      pctx.fillStyle = rockGrad;
      pctx.strokeStyle = 'rgba(18, 22, 22, 0.42)';
      pctx.lineWidth = 1.2;
      pctx.beginPath();
      pctx.moveTo(-obs.radius, 5);
      pctx.lineTo(-obs.radius * 0.72, -obs.radius * 0.76);
      pctx.lineTo(0, -obs.radius * 0.92);
      pctx.lineTo(obs.radius * 0.85, -obs.radius * 0.6);
      pctx.lineTo(obs.radius, 6);
      pctx.lineTo(obs.radius * 0.35, obs.radius * 0.72);
      pctx.lineTo(-obs.radius * 0.62, obs.radius * 0.68);
      pctx.closePath();
      pctx.fill();
      pctx.stroke();

      pctx.fillStyle = 'rgba(236, 232, 210, 0.16)';
      pctx.beginPath();
      pctx.moveTo(-obs.radius * 0.52, -obs.radius * 0.6);
      pctx.lineTo(0, -obs.radius * 0.82);
      pctx.lineTo(obs.radius * 0.45, -obs.radius * 0.35);
      pctx.lineTo(-obs.radius * 0.18, -obs.radius * 0.05);
      pctx.closePath();
      pctx.fill();
    });
    ctx.drawImage(rock.canvas, -rock.ox, -rock.oy);
  }

  ctx.restore();
}

export function drawBreakableProps(ctx: CanvasRenderingContext2D, props: BreakableProp[]): void {
  const propAo = getRadialGlowSprite('breakable_ao', 96, [
    [0, 'rgba(8, 10, 10, 0.6)'],
    [0.55, 'rgba(10, 12, 12, 0.25)'],
    [1, 'rgba(10, 12, 12, 0)'],
  ]);

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.drawImage(propAo, -p.radius * 1.35 - 2, -p.radius * 0.3, p.radius * 2.7, p.radius * 1.4);

    const flash = (p.hitFlashTimer ?? 0) > 0;
    const baked = getBakedPropSprite(
      `breakable:${p.kind}:${flash ? 1 : 0}`,
      48,
      44,
      24,
      28,
      (pctx) => {
        if (p.kind === 'crate') {
          const crateGrad = pctx.createLinearGradient(14, -18, -14, 10);
          crateGrad.addColorStop(0, flash ? '#fff6e0' : '#a87d56');
          crateGrad.addColorStop(0.65, flash ? '#fff6e0' : '#734e31');
          crateGrad.addColorStop(1, flash ? '#fff6e0' : '#452d1c');
          pctx.fillStyle = crateGrad;
          pctx.strokeStyle = 'rgba(30, 20, 12, 0.46)';
          pctx.lineWidth = 1.15;
          pctx.beginPath();
          pctx.roundRect(-16, -18, 32, 26, 2.5);
          pctx.fill();
          pctx.stroke();
          if (!flash) {
            pctx.strokeStyle = 'rgba(42, 26, 14, 0.36)';
            pctx.lineWidth = 1;
            pctx.beginPath();
            pctx.moveTo(-15, -9);
            pctx.lineTo(15, -9);
            pctx.moveTo(-15, -1);
            pctx.lineTo(15, -1);
            pctx.stroke();
            pctx.strokeStyle = 'rgba(54, 34, 18, 0.46)';
            pctx.lineWidth = 1.6;
            pctx.beginPath();
            pctx.moveTo(-13, -15);
            pctx.lineTo(13, 5);
            pctx.stroke();
            pctx.strokeStyle = 'rgba(240, 214, 168, 0.38)';
            pctx.lineWidth = 1.2;
            pctx.beginPath();
            pctx.moveTo(-14, -16.5);
            pctx.lineTo(14, -16.5);
            pctx.stroke();
            pctx.fillStyle = 'rgba(46, 48, 48, 0.78)';
            pctx.fillRect(-15.5, -17.5, 4.5, 4.5);
            pctx.fillRect(11, -17.5, 4.5, 4.5);
            pctx.fillRect(-15.5, 3, 4.5, 4.5);
            pctx.fillRect(11, 3, 4.5, 4.5);
          }
        } else {
          const jarGrad = pctx.createRadialGradient(5, -11, 2, 0, -5, 17);
          jarGrad.addColorStop(0, flash ? '#fff6e0' : '#d2845a');
          jarGrad.addColorStop(0.55, flash ? '#fff6e0' : '#8f4d31');
          jarGrad.addColorStop(1, flash ? '#fff6e0' : '#4a2518');
          pctx.fillStyle = jarGrad;
          pctx.strokeStyle = 'rgba(34, 16, 12, 0.44)';
          pctx.lineWidth = 1.15;
          pctx.beginPath();
          pctx.ellipse(0, -4, 14, 14, 0, 0, Math.PI * 2);
          pctx.fill();
          pctx.stroke();
          if (!flash) {
            pctx.fillStyle = 'rgba(255, 232, 206, 0.24)';
            pctx.beginPath();
            pctx.ellipse(5, -9, 4.2, 2.2, -0.55, 0, Math.PI * 2);
            pctx.fill();
          }
          pctx.fillStyle = flash ? '#ffffff' : '#ad3b2f';
          pctx.strokeStyle = 'rgba(34, 16, 12, 0.44)';
          pctx.lineWidth = 1.1;
          pctx.beginPath();
          pctx.roundRect(-7, -21, 14, 7, 2);
          pctx.fill();
          pctx.stroke();
          pctx.strokeStyle = 'rgba(232, 192, 112, 0.72)';
          pctx.lineWidth = 1.2;
          pctx.beginPath();
          pctx.moveTo(-6.5, -16);
          pctx.lineTo(6.5, -16);
          pctx.stroke();
          if (!flash) {
            pctx.fillStyle = 'rgba(239, 226, 198, 0.92)';
            pctx.beginPath();
            pctx.moveTo(0, -10);
            pctx.lineTo(5.5, -4);
            pctx.lineTo(0, 2);
            pctx.lineTo(-5.5, -4);
            pctx.closePath();
            pctx.fill();
            pctx.fillStyle = '#8e281f';
            pctx.font = 'bold 7px "Noto Serif SC", serif';
            pctx.textAlign = 'center';
            pctx.fillText('酒', 0, -1.5);
          }
        }
      }
    );
    ctx.drawImage(baked.canvas, -baked.ox, -baked.oy);
    ctx.restore();
  }
}

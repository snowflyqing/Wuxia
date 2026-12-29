import { RARITY_META } from '../data/equipment';
import { ArenaTheme, BreakableProp, LootDrop } from '../types';

const radialGlowCache = new Map<string, HTMLCanvasElement>();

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

      const grad = ctx.createLinearGradient(0, -bob, 0, -bob - beamH);
      grad.addColorStop(0, mainColor);
      grad.addColorStop(0.55, mainColor);
      grad.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.save();
      ctx.globalAlpha = (isImmortalDrop ? 0.72 : isLegendOrFrag ? 0.56 : isEpicDrop ? 0.42 : 0.32) * shimmer;
      ctx.fillStyle = grad;
      ctx.fillRect(-outerHalfW, -bob - beamH, outerHalfW * 2, beamH);

      // Bright luminous inner core pillar for high-rarity drops
      if (isImmortalDrop || isLegendOrFrag) {
        const coreGrad = ctx.createLinearGradient(0, -bob, 0, -bob - beamH * 0.92);
        coreGrad.addColorStop(0, isImmortalDrop ? '#ffe6a3' : '#fff6d1');
        coreGrad.addColorStop(0.45, isImmortalDrop ? '#ff9485' : mainColor);
        coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = isImmortalDrop ? 0.82 : 0.65;
        ctx.fillStyle = coreGrad;
        ctx.fillRect(-coreHalfW, -bob - beamH * 0.92, coreHalfW * 2, beamH * 0.92);

        // Subtle rising spark motes inside the pillar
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
    const isCrimsonHall = arena.id === 'juxian_hall';
    const isSummit = arena.id === 'bright_summit';
    const isBlackWood = arena.id === 'black_wood_cliff';
    const isShaolin = arena.id === 'shaolin_pavilion';

    const drawOctagon = (cx: number, cy: number, rx: number, ry: number) => {
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(a) * rx;
        const py = cy + Math.sin(a) * ry;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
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

    // Stepped octagonal stone plinth (soft ink-wash contour grounded into the painted stone)
    const baseGrad = ctx.createLinearGradient(obs.radius, -10, -obs.radius, 12);
    baseGrad.addColorStop(0, plinthTop);
    baseGrad.addColorStop(1, plinthSide);
    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = 'rgba(18, 22, 20, 0.48)';
    ctx.lineWidth = 1.25;
    drawOctagon(0, 4, obs.radius * 1.04, obs.radius * 0.78);
    ctx.fill();
    ctx.stroke();

    // Inner beveled stone collar & warm top-right rim highlight
    ctx.strokeStyle = 'rgba(232, 226, 202, 0.28)';
    ctx.lineWidth = 1.1;
    drawOctagon(0, 2, obs.radius * 0.86, obs.radius * 0.64);
    ctx.stroke();

    // Vertical carved column shaft (gives grounded 2.5D height without heavy sticker borders)
    const shaftW = obs.radius * 1.32;
    const shaftH = 26;
    const shaftGrad = ctx.createLinearGradient(-shaftW * 0.5, 0, shaftW * 0.5, 0);
    shaftGrad.addColorStop(0, pillarDark);
    shaftGrad.addColorStop(0.55, pillarMid);
    shaftGrad.addColorStop(1, pillarLight);
    ctx.fillStyle = shaftGrad;
    ctx.strokeStyle = 'rgba(16, 20, 18, 0.46)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-shaftW * 0.5, -shaftH + 2, shaftW, shaftH, [3, 3, 7, 7]);
    ctx.fill();
    ctx.stroke();

    // Soft vertical fluting & stone weathering strokes
    ctx.strokeStyle = 'rgba(14, 18, 16, 0.26)';
    ctx.lineWidth = 1;
    for (const fx of [-0.32, -0.1, 0.14, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(shaftW * fx, -shaftH + 5);
      ctx.lineTo(shaftW * fx, -1);
      ctx.stroke();
    }

    // Subtle sunlit vertical highlight along the right shaft edge
    ctx.strokeStyle = 'rgba(240, 232, 204, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(shaftW * 0.42, -shaftH + 5);
    ctx.lineTo(shaftW * 0.42, -2);
    ctx.stroke();

    // Gilded / crimson waist band ring
    ctx.strokeStyle =
      isCrimsonHall || isSummit || isShaolin
        ? 'rgba(232, 189, 99, 0.62)'
        : isBlackWood
          ? 'rgba(230, 86, 114, 0.58)'
          : 'rgba(207, 178, 112, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-shaftW * 0.48, -9);
    ctx.quadraticCurveTo(0, -4, shaftW * 0.48, -9);
    ctx.stroke();

    // Stepped octagonal carved capstone with soft ink edge
    const capGrad = ctx.createLinearGradient(obs.radius * 0.7, -34, -obs.radius * 0.7, -14);
    capGrad.addColorStop(0, pillarLight);
    capGrad.addColorStop(1, pillarMid);
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = 'rgba(16, 20, 18, 0.46)';
    ctx.lineWidth = 1.2;
    drawOctagon(0, -shaftH, obs.radius * 0.86, obs.radius * 0.6);
    ctx.fill();
    ctx.stroke();

    // Top inner engraved medallion + warm sunlit wash
    ctx.fillStyle = 'rgba(244, 236, 210, 0.08)';
    drawOctagon(2, -shaftH - 1, obs.radius * 0.72, obs.radius * 0.49);
    ctx.fill();
    ctx.strokeStyle =
      isCrimsonHall || isSummit || isShaolin
        ? 'rgba(232, 189, 99, 0.48)'
        : isBlackWood
          ? 'rgba(230, 86, 114, 0.48)'
          : 'rgba(22, 28, 26, 0.32)';
    ctx.lineWidth = 1.1;
    drawOctagon(0, -shaftH, obs.radius * 0.56, obs.radius * 0.39);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(18, 22, 20, 0.32)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.42, -shaftH - 2);
    ctx.lineTo(-obs.radius * 0.14, -shaftH + 4);
    ctx.lineTo(obs.radius * 0.08, -shaftH + 1);
    ctx.stroke();

    // Soft mossy wash around huashan/peach stone base for grounded integration
    if (!isCrimsonHall && !isSummit && !isBlackWood && !isShaolin) {
      ctx.fillStyle = 'rgba(92, 122, 78, 0.38)';
      ctx.beginPath();
      ctx.ellipse(-obs.radius * 0.48, 5, 9, 4.2, -0.25, 0, Math.PI * 2);
      ctx.ellipse(obs.radius * 0.34, 8, 6.5, 2.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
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

    // Heavy tripod bronze bowl with warm rim highlight
    const bowlGrad = ctx.createRadialGradient(
      obs.radius * 0.25,
      -obs.radius * 0.3,
      4,
      0,
      0,
      obs.radius
    );
    bowlGrad.addColorStop(0, '#6e5638');
    bowlGrad.addColorStop(1, '#261d14');
    ctx.fillStyle = bowlGrad;
    ctx.strokeStyle = 'rgba(16, 12, 9, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, obs.radius, obs.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 178, 86, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -4, obs.radius * 0.82, obs.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing coal bed + dancing layered flames
    ctx.fillStyle = '#c8421f';
    ctx.beginPath();
    ctx.ellipse(0, -5, obs.radius * 0.6, obs.radius * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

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

    // Carved square granite base & stone pedestal post (soft ink contours + warm bounced light)
    const lBaseGrad = ctx.createLinearGradient(obs.radius * 0.6, -2, -obs.radius * 0.6, 10);
    lBaseGrad.addColorStop(0, '#626c64');
    lBaseGrad.addColorStop(1, '#363f3b');
    ctx.fillStyle = lBaseGrad;
    ctx.strokeStyle = 'rgba(18, 22, 20, 0.45)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(-obs.radius * 0.62, -2, obs.radius * 1.24, 12, 3);
    ctx.fill();
    ctx.stroke();

    const postGrad = ctx.createLinearGradient(0, -15, 0, -2);
    postGrad.addColorStop(0, '#8d7a58');
    postGrad.addColorStop(0.55, '#59635d');
    postGrad.addColorStop(1, '#434d48');
    ctx.fillStyle = postGrad;
    ctx.beginPath();
    ctx.roundRect(-obs.radius * 0.34, -15, obs.radius * 0.68, 14, 2);
    ctx.fill();
    ctx.stroke();

    // Glowing paper lantern firebox with delicate wood lattice mullions
    const coreGrad = ctx.createRadialGradient(0, -24, 2, 0, -24, obs.radius * 0.62);
    coreGrad.addColorStop(0, '#fff9de');
    coreGrad.addColorStop(0.55, '#f6be58');
    coreGrad.addColorStop(1, '#be6a24');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.roundRect(-obs.radius * 0.48, -33, obs.radius * 0.96, 19, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(64, 42, 22, 0.56)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.16, -33);
    ctx.lineTo(-obs.radius * 0.16, -14);
    ctx.moveTo(obs.radius * 0.16, -33);
    ctx.lineTo(obs.radius * 0.16, -14);
    ctx.stroke();

    // Curved upturned carved stone eaves roof with warm underside bounce + soft ink edge
    const roofGrad = ctx.createLinearGradient(obs.radius, -46, -obs.radius, -30);
    roofGrad.addColorStop(0, '#727c72');
    roofGrad.addColorStop(0.7, '#454f4a');
    roofGrad.addColorStop(1, '#2d3632');
    ctx.fillStyle = roofGrad;
    ctx.strokeStyle = 'rgba(18, 22, 20, 0.46)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 1.15, -31);
    ctx.quadraticCurveTo(-obs.radius * 0.42, -37, 0, -45);
    ctx.quadraticCurveTo(obs.radius * 0.42, -37, obs.radius * 1.15, -31);
    ctx.lineTo(obs.radius * 0.72, -31);
    ctx.lineTo(-obs.radius * 0.72, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm golden rim along the underside of the lantern eaves
    ctx.strokeStyle = 'rgba(255, 210, 128, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.72, -31.5);
    ctx.lineTo(obs.radius * 0.72, -31.5);
    ctx.stroke();

    ctx.fillStyle = '#758077';
    ctx.strokeStyle = 'rgba(18, 22, 20, 0.44)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -46, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
    const canopy = isBlossom
      ? ([
          [-16 + sway, -13, 25, '#a84f68', '#e88ca6'],
          [17 + sway, -11, 23, '#c46884', '#f7b2c6'],
          [0 + sway, -25, 29, '#de8aa2', '#ffdbe5'],
        ] as const)
      : ([
          [-14 + sway, -14, 24, '#1e332a', '#3c634e'],
          [16 + sway, -12, 22, '#233d32', '#47735a'],
          [0 + sway, -24, 27, '#29493b', '#568568'],
        ] as const);
    for (const [cx, cy, cr, darkCol, lightCol] of canopy) {
      const cg = ctx.createRadialGradient(cx + cr * 0.25, cy - cr * 0.25, 3, cx, cy, cr);
      cg.addColorStop(0, lightCol);
      cg.addColorStop(1, darkCol);
      ctx.fillStyle = cg;
      ctx.strokeStyle = isBlossom ? 'rgba(64, 28, 38, 0.45)' : 'rgba(16, 26, 22, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Painterly weathered scholar rock with warm top-right highlight
    const rockGrad = ctx.createLinearGradient(obs.radius, -obs.radius, -obs.radius, obs.radius);
    rockGrad.addColorStop(0, '#788279');
    rockGrad.addColorStop(0.55, '#4c5754');
    rockGrad.addColorStop(1, '#262e2c');
    ctx.fillStyle = rockGrad;
    ctx.strokeStyle = 'rgba(18, 22, 22, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-obs.radius, 5);
    ctx.lineTo(-obs.radius * 0.72, -obs.radius * 0.76);
    ctx.lineTo(0, -obs.radius * 0.92);
    ctx.lineTo(obs.radius * 0.85, -obs.radius * 0.6);
    ctx.lineTo(obs.radius, 6);
    ctx.lineTo(obs.radius * 0.35, obs.radius * 0.72);
    ctx.lineTo(-obs.radius * 0.62, obs.radius * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(236, 232, 210, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.52, -obs.radius * 0.6);
    ctx.lineTo(0, -obs.radius * 0.82);
    ctx.lineTo(obs.radius * 0.45, -obs.radius * 0.35);
    ctx.lineTo(-obs.radius * 0.18, -obs.radius * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawBreakableProps(ctx: CanvasRenderingContext2D, props: BreakableProp[]): void {
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    // Soft radial contact shadow
    const propAo = getRadialGlowSprite('breakable_ao', 96, [
      [0, 'rgba(8, 10, 10, 0.6)'],
      [0.55, 'rgba(10, 12, 12, 0.25)'],
      [1, 'rgba(10, 12, 12, 0)'],
    ]);
    ctx.drawImage(propAo, -p.radius * 1.35 - 2, -p.radius * 0.3, p.radius * 2.7, p.radius * 1.4);

    const flash = (p.hitFlashTimer ?? 0) > 0;
    if (p.kind === 'crate') {
      const crateGrad = ctx.createLinearGradient(14, -18, -14, 10);
      crateGrad.addColorStop(0, flash ? '#fff6e0' : '#a87d56');
      crateGrad.addColorStop(0.65, flash ? '#fff6e0' : '#734e31');
      crateGrad.addColorStop(1, flash ? '#fff6e0' : '#452d1c');
      ctx.fillStyle = crateGrad;
      ctx.strokeStyle = 'rgba(30, 20, 12, 0.46)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.roundRect(-16, -18, 32, 26, 2.5);
      ctx.fill();
      ctx.stroke();
      if (!flash) {
        // Horizontal weathered wooden planks
        ctx.strokeStyle = 'rgba(42, 26, 14, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-15, -9);
        ctx.lineTo(15, -9);
        ctx.moveTo(-15, -1);
        ctx.lineTo(15, -1);
        ctx.stroke();
        // Diagonal timber cross-brace + sunlit top edge
        ctx.strokeStyle = 'rgba(54, 34, 18, 0.46)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, -15);
        ctx.lineTo(13, 5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(240, 214, 168, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-14, -16.5);
        ctx.lineTo(14, -16.5);
        ctx.stroke();
        // Soft weathered iron corner brackets with tiny brass rivets
        ctx.fillStyle = 'rgba(46, 48, 48, 0.78)';
        ctx.fillRect(-15.5, -17.5, 4.5, 4.5);
        ctx.fillRect(11, -17.5, 4.5, 4.5);
        ctx.fillRect(-15.5, 3, 4.5, 4.5);
        ctx.fillRect(11, 3, 4.5, 4.5);
      }
    } else {
      // Taller soft-inked glazed stoneware wine jar with crimson cloth cap & label
      const jarGrad = ctx.createRadialGradient(5, -11, 2, 0, -5, 17);
      jarGrad.addColorStop(0, flash ? '#fff6e0' : '#d2845a');
      jarGrad.addColorStop(0.55, flash ? '#fff6e0' : '#8f4d31');
      jarGrad.addColorStop(1, flash ? '#fff6e0' : '#4a2518');
      ctx.fillStyle = jarGrad;
      ctx.strokeStyle = 'rgba(34, 16, 12, 0.44)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(0, -4, 14, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Subtle ceramic glaze highlight on upper-right curve
      if (!flash) {
        ctx.fillStyle = 'rgba(255, 232, 206, 0.24)';
        ctx.beginPath();
        ctx.ellipse(5, -9, 4.2, 2.2, -0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      // Neck & muted crimson cloth seal
      ctx.fillStyle = flash ? '#ffffff' : '#ad3b2f';
      ctx.strokeStyle = 'rgba(34, 16, 12, 0.44)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-7, -21, 14, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 192, 112, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6.5, -16);
      ctx.lineTo(6.5, -16);
      ctx.stroke();
      // Subtle aged paper diamond label
      if (!flash) {
        ctx.fillStyle = 'rgba(239, 226, 198, 0.92)';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(5.5, -4);
        ctx.lineTo(0, 2);
        ctx.lineTo(-5.5, -4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8e281f';
        ctx.font = 'bold 7px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText('酒', 0, -1.5);
      }
    }
    ctx.restore();
  }
}

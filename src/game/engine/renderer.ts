import { RARITY_META } from '../data/equipment';
import {
  ActorEntity,
  Afterimage,
  ArenaTheme,
  BaguaArrayEffect,
  BreakableProp,
  FloatingText,
  GroundWave,
  LootDrop,
  Projectile,
  ShockwaveRing,
  SlashArcEffect,
} from '../types';
import { ParticlePool } from './particles';
import { drawPixelSprite, type PixelSpriteKey, resolveActorSpriteKey } from './pixelSprites';
import {
  drawArenaBackdropImage,
  drawScreenAmbientMotes,
  preloadArenaBackdrop,
} from './arenaBackdrops';
import {
  drawArticulatedWuxiaSprite,
  drawWuxiaCastShadow,
  drawWuxiaCharacterSprite,
  preloadSectSprites,
  preloadSpritesForKeys,
  WUXIA_SPRITE_ASSETS,
} from './wuxiaSprites';
import { computeActorRigPose, type WeaponVisualKind } from './actorRig';
import { computeCastShadowParams } from './combatPose';
import { computeQiyuCompassPosition } from './qiyuCompass';
import {
  drawBreakableProps,
  drawLootDrops,
  drawObstacle,
  getRadialGlowSprite,
} from './rendererProps';

export interface RenderFrameState {
  arena: ArenaTheme;
  player: ActorEntity;
  enemies: ActorEntity[];
  remotePlayers: ActorEntity[];
  obstacles: ArenaTheme['obstacles'];
  breakableProps?: BreakableProp[];
  groundWaves?: GroundWave[];
  baguaArrays?: BaguaArrayEffect[];
  lootDrops: LootDrop[];
  projectiles: Projectile[];
  slashes: SlashArcEffect[];
  shockwaves: ShockwaveRing[];
  afterimages: Afterimage[];
  floatingTexts: FloatingText[];
  particles: ParticlePool;
  cameraX: number;
  cameraY: number;
  zoom?: number;
  shakeX: number;
  shakeY: number;
  time: number;
  rainMood: boolean;
  qiyuAvailable: boolean;
  nearQiyu: boolean;
  showMinimap: boolean;
  comboCount: number;
}

const floorCache = new Map<string, HTMLCanvasElement>();

function getOrCreateFloorCache(arena: ArenaTheme): HTMLCanvasElement {
  const existing = floorCache.get(arena.id);
  if (existing) return existing;
  const off = document.createElement('canvas');
  off.width = arena.width + 32;
  off.height = arena.height + 32;
  const octx = off.getContext('2d');
  if (octx) {
    drawArenaFloorStatic(octx, arena);
  }
  floorCache.set(arena.id, off);
  return off;
}

/**
 * Painterly blue-green ink-wash 2D courtyard renderer.
 * Draws cached stone tile courts, drifting mist, pine trees, glowing lanterns,
 * silk-sash martial artists with conical hats, sweeping calligraphy slash ribbons,
 * telegraph sightlines, and an authentic corner courtyard minimap.
 */
const preloadedArenaIds = new Set<string>();

function preloadArenaSprites(arena: ArenaTheme): void {
  preloadSectSprites();
  preloadArenaBackdrop(arena.id);
  if (preloadedArenaIds.has(arena.id)) return;
  preloadedArenaIds.add(arena.id);
  const keys: (string | undefined)[] = [];
  if (arena.enemyThemes) {
    keys.push(
      arena.enemyThemes.bandit?.spriteKey,
      arena.enemyThemes.assassin?.spriteKey,
      arena.enemyThemes.charger?.spriteKey
    );
  }
  keys.push(arena.bossProfile?.spriteKey);
  if (arena.bosses) {
    for (const b of arena.bosses) {
      keys.push(b.spriteKey);
    }
  }
  preloadSpritesForKeys(keys);
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: RenderFrameState
): void {
  preloadArenaSprites(s.arena);
  ctx.save();

  // Base ink backdrop outside courtyard wall
  ctx.fillStyle = s.arena.bgBase;
  ctx.fillRect(0, 0, width, height);

  // Apply camera transform with optional responsive zoom + trauma shake
  const zoom = s.zoom ?? 1;
  ctx.translate(Math.round(width * 0.5 + s.shakeX), Math.round(height * 0.5 + s.shakeY));
  if (zoom !== 1) ctx.scale(zoom, zoom);
  ctx.translate(-s.cameraX, -s.cameraY);

  // 1. Hand-painted ink-wash arena backdrop (with fallback to cached geometric stone court) + soft beneath-actor mist
  const drewBackdrop = drawArenaBackdropImage(ctx, s.arena, s.time);
  if (!drewBackdrop) {
    ctx.drawImage(getOrCreateFloorCache(s.arena), 0, 0);
    drawArenaCenterpiece(ctx, s.arena, s.time);
  }
  drawAmbientMist(ctx, s.arena, s.time);

  // 2. Decorative courtyard pond (fallback only when hand-painted backdrop isn't loaded yet)
  if (!drewBackdrop && s.arena.hasPond && s.arena.pond) {
    drawPond(ctx, s.arena.pond.x, s.arena.pond.y, s.arena.pond.rx, s.arena.pond.ry, s.time);
    if (s.arena.id === 'peach_blossom') {
      drawPeachDock(ctx, s.arena.pond.x - s.arena.pond.rx - 108, s.arena.pond.y - 46);
    }
  }

  // 3. Qiyu glowing jade stele shrine + destructible supply props + physical loot drops
  drawQiyuStele(ctx, s.arena.qiyuSpot.x, s.arena.qiyuSpot.y, s.time, s.qiyuAvailable, s.nearQiyu);
  if (s.breakableProps && s.breakableProps.length > 0) {
    drawBreakableProps(ctx, s.breakableProps);
  }
  drawLootDrops(ctx, s.lootDrops, s.time);

  // 3.5 Jumpable Boss ground shockwave rings & Wudang Bagua pulse arrays
  if (s.baguaArrays && s.baguaArrays.length > 0) {
    drawBaguaArrays(ctx, s.baguaArrays, s.time);
  }
  if (s.groundWaves && s.groundWaves.length > 0) {
    drawGroundWaves(ctx, s.groundWaves);
  }

  // 4. Decorative shockwave rings
  for (let i = 0; i < s.shockwaves.length; i++) {
    const r = s.shockwaves[i];
    const t = 1 - r.life / r.maxLife;
    const rad = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 3));
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1.2, r.lineWidth * (1 - t * 0.7));
    ctx.beginPath();
    ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Enemy ground windup telegraphs (drawn beneath actors for clarity!)
  for (let i = 0; i < s.enemies.length; i++) {
    const e = s.enemies[i];
    if (!e.dead && e.phase === 'windup') {
      drawTelegraph(ctx, e, s.time);
    }
  }

  // 6. Qinggong dash sect-tinted ink silhouette afterimages
  for (let i = 0; i < s.afterimages.length; i++) {
    const a = s.afterimages[i];
    const ratio = Math.max(0, a.life / a.maxLife);
    const alpha = ratio * 0.48;
    const elev = a.z ?? 0;
    const facingRight = a.facingRight ?? Math.cos(a.facing) >= 0;
    const spriteScale = (a.scale ?? 1) * (0.94 + ratio * 0.06);

    ctx.save();
    // Soft ground wind trace under leaping silhouette
    ctx.fillStyle = a.color;
    ctx.globalAlpha = alpha * 0.28;
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 8, 17 * ratio, 5.5 * ratio, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    let drewSilhouette = false;
    if (a.spriteKey && a.spriteKey in WUXIA_SPRITE_ASSETS) {
      drewSilhouette = drawWuxiaCharacterSprite(ctx, a.spriteKey as PixelSpriteKey, {
        x: a.x,
        y: a.y + 12 - elev,
        facingRight,
        tintColor: a.color,
        scaleMult: spriteScale,
      });
    }
    if (!drewSilhouette) {
      ctx.translate(a.x, a.y - elev);
      ctx.rotate(a.facing);
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.ellipse(-4, 0, 18 * ratio, 9 * ratio, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

interface DrawableSlot {
  y: number;
  kind: 0 | 1 | 2;
  obs?: ArenaTheme['obstacles'][number];
  actor?: ActorEntity;
}

const pooledDrawables: DrawableSlot[] = [];

  // 7. Y-sorted entities (actors + obstacles) for crisp 2.5D depth (zero closure allocations)
  pooledDrawables.length = 0;

  for (let i = 0; i < s.obstacles.length; i++) {
    const obs = s.obstacles[i];
    pooledDrawables.push({ y: obs.y, kind: 0, obs });
  }

  for (let i = 0; i < s.remotePlayers.length; i++) {
    const rp = s.remotePlayers[i];
    pooledDrawables.push({ y: rp.y, kind: 1, actor: rp });
  }

  for (let i = 0; i < s.enemies.length; i++) {
    const e = s.enemies[i];
    pooledDrawables.push({ y: e.y, kind: 1, actor: e });
  }

  pooledDrawables.push({ y: s.player.y, kind: 2, actor: s.player });

  pooledDrawables.sort((a, b) => a.y - b.y);
  for (let i = 0; i < pooledDrawables.length; i++) {
    const d = pooledDrawables[i];
    if (d.kind === 0) {
      drawObstacle(ctx, d.obs!, s.arena, s.time);
    } else {
      drawActor(ctx, d.actor!, s.time, d.kind === 2, s.arena);
    }
  }

  // 8. Projectiles (darts & sword qi waves)
  for (let i = 0; i < s.projectiles.length; i++) {
    drawProjectile(ctx, s.projectiles[i], s.time);
  }

  // 9. Sweeping calligraphy blade slash ribbons
  for (let i = 0; i < s.slashes.length; i++) {
    drawSlashArc(ctx, s.slashes[i]);
  }

  // 10. Pooled particle bursts
  drawParticles(ctx, s.particles);

  // 11. Floating ink damage numbers
  for (let i = 0; i < s.floatingTexts.length; i++) {
    drawFloatingText(ctx, s.floatingTexts[i]);
  }

  ctx.restore();

  // 12. Off-screen Qiyu shrine compass pointer (subtle golden chevron)
  if (s.qiyuAvailable && s.showMinimap) {
    drawQiyuCompass(ctx, width, height, s);
  }

  // 13. Screen-space atmosphere: warm lantern / twilight vignette + rain overlay
  drawScreenAtmosphere(ctx, width, height, s);

  // 14. Corner courtyard minimap (real geometry projection)
  if (s.showMinimap) {
    drawMinimap(ctx, width, height, s);
  }
}

function drawArenaFloorStatic(
  ctx: CanvasRenderingContext2D,
  arena: ArenaTheme
): void {
  const { width, height } = arena;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const margin = 44;

  // Outer drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(14, 18, width, height);

  if (arena.id === 'peach_blossom') {
    // 绯樱渡口: Mossy riverside terrace + wooden boardwalk pier + stepping stone path
    ctx.fillStyle = '#2e4036';
    ctx.fillRect(0, 0, width, height);

    // Organic dappled moss patches
    for (let i = 0; i < 42; i++) {
      const px = ((i * 211 + 83) % (width - 120)) + 60;
      const py = ((i * 157 + 49) % (height - 120)) + 60;
      const r = 46 + (i % 5) * 18;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 118, 92, 0.22)' : 'rgba(28, 44, 34, 0.24)';
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.25, r * 0.85, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Curved dirt/stone walkway winding toward the pond dock
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 200, 168, 0.28)';
    ctx.lineWidth = 78;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(120, height * 0.54);
    ctx.bezierCurveTo(width * 0.34, height * 0.32, width * 0.56, height * 0.68, width - 320, height * 0.5);
    ctx.stroke();

    // Stepping flagstones along the winding trail
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const sx = 140 + t * (width - 470);
      const sy = height * 0.52 + Math.sin(t * Math.PI * 2) * 58;
      ctx.fillStyle = i % 2 === 0 ? '#556157' : '#49544b';
      ctx.strokeStyle = 'rgba(20, 28, 24, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 26, 17, Math.sin(i) * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Scattered fallen pink petals baked into floor
    for (let i = 0; i < 85; i++) {
      const px = (i * 193 + 31) % width;
      const py = (i * 127 + 59) % height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 182, 200, 0.42)' : 'rgba(242, 138, 162, 0.32)';
      ctx.beginPath();
      ctx.ellipse(px, py, 5, 2.5, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Bamboo-framed garden border
    ctx.strokeStyle = '#2c221b';
    ctx.lineWidth = 18;
    ctx.strokeRect(margin - 9, margin - 9, width - margin * 2 + 18, height - margin * 2 + 18);
    ctx.strokeStyle = '#8b6a48';
    ctx.lineWidth = 3;
    ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    return;
  }

  if (arena.id === 'juxian_hall') {
    // 啸风山庄: Grand crimson banquet hall with ebony-and-clay tiles & royal red carpet
    ctx.fillStyle = '#332823';
    ctx.fillRect(0, 0, width, height);

    const tile = 74;
    for (let gy = 0; gy < Math.ceil(height / tile); gy++) {
      for (let gx = 0; gx < Math.ceil(width / tile); gx++) {
        const checker = (gx + gy) % 2 === 0;
        ctx.fillStyle = checker ? '#42362e' : '#352b25';
        ctx.fillRect(gx * tile, gy * tile, tile, tile);
        ctx.strokeStyle = 'rgba(18, 12, 10, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx * tile + 0.5, gy * tile + 0.5, tile - 1, tile - 1);
      }
    }

    // Northern ceremonial timber dais
    ctx.fillStyle = '#4a2820';
    ctx.fillRect(cx - 240, 44, 480, 120);
    ctx.strokeStyle = '#cfa041';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 240, 44, 480, 120);

    // Grand central crimson carpet runner with golden fretwork borders
    const carpetW = 190;
    ctx.fillStyle = '#6f221d';
    ctx.fillRect(cx - carpetW / 2, 164, carpetW, height - 208);
    ctx.strokeStyle = '#cfa041';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - carpetW / 2 + 10, 164, carpetW - 20, height - 208);

    // Cross banquet aisle
    const aisleH = 112;
    ctx.fillStyle = '#63201b';
    ctx.fillRect(44, cy - aisleH / 2, width - 88, aisleH);
    ctx.strokeStyle = 'rgba(207, 160, 65, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(44, cy - aisleH / 2 + 8, width - 88, aisleH - 16);

    // Timber veranda eaves bordering north & south walls
    ctx.fillStyle = '#241714';
    ctx.fillRect(0, 0, width, 46);
    ctx.fillRect(0, height - 46, width, 46);
    ctx.strokeStyle = '#a33329';
    ctx.lineWidth = 5;
    ctx.strokeRect(margin - 9, margin - 9, width - margin * 2 + 18, height - margin * 2 + 18);
    ctx.strokeStyle = '#cfa041';
    ctx.lineWidth = 2;
    ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    return;
  }

  if (arena.id === 'bright_summit') {
    // 赤霄古坛: Sacred hexagonal obsidian & gilded-sun altar
    ctx.fillStyle = '#181e24';
    ctx.fillRect(0, 0, width, height);

    // Concentric radial basalt slabs
    const rings = [520, 410, 300, 195];
    for (let i = 0; i < rings.length; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#273038' : '#20272e';
      ctx.strokeStyle = i === 1 ? 'rgba(232, 189, 99, 0.35)' : 'rgba(12, 16, 20, 0.6)';
      ctx.lineWidth = i === 1 ? 3 : 2;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(a) * rings[i] * 1.18;
        const py = cy + Math.sin(a) * rings[i] * 0.85;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 8 radiating gilded sun rays carved into stone
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.strokeStyle = 'rgba(232, 189, 99, 0.25)';
      ctx.lineWidth = i % 2 === 0 ? 12 : 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 95, Math.sin(a) * 95);
      ctx.lineTo(Math.cos(a) * 440, Math.sin(a) * 320);
      ctx.stroke();
    }
    ctx.restore();

    // Heavy obsidian citadel rampart border
    ctx.strokeStyle = '#0e1216';
    ctx.lineWidth = 22;
    ctx.strokeRect(margin - 11, margin - 11, width - margin * 2 + 22, height - margin * 2 + 22);
    ctx.strokeStyle = '#e8bd63';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    return;
  }

  if (arena.id === 'black_wood_cliff') {
    // 断云崖顶: Windswept jagged cliff basalt, crimson-silk carpet aisle & sun-moon stone carvings
    ctx.fillStyle = '#221522';
    ctx.fillRect(0, 0, width, height);

    const tile = 78;
    for (let gy = 0; gy < Math.ceil(height / tile); gy++) {
      for (let gx = 0; gx < Math.ceil(width / tile); gx++) {
        const checker = (gx + gy) % 2 === 0;
        ctx.fillStyle = checker ? '#341f35' : '#2b192d';
        ctx.fillRect(gx * tile, gy * tile, tile, tile);
        ctx.strokeStyle = 'rgba(18, 10, 20, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx * tile + 0.5, gy * tile + 0.5, tile - 1, tile - 1);
      }
    }

    // Central deep-crimson embroidered runner
    const runnerW = 210;
    ctx.fillStyle = '#591624';
    ctx.fillRect(cx - runnerW / 2, 44, runnerW, height - 88);
    ctx.strokeStyle = '#e63956';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx - runnerW / 2 + 12, 44, runnerW - 24, height - 88);

    // Jagged cliffside fortress border
    ctx.strokeStyle = '#140c16';
    ctx.lineWidth = 20;
    ctx.strokeRect(margin - 10, margin - 10, width - margin * 2 + 20, height - margin * 2 + 20);
    ctx.strokeStyle = '#d93850';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    return;
  }

  if (arena.id === 'shaolin_pavilion') {
    // 古刹梵音阁: Aged incense-burnished timber floor & sacred golden mandala flagstones
    ctx.fillStyle = '#262017';
    ctx.fillRect(0, 0, width, height);

    // Long timber planking
    const plankH = 48;
    for (let gy = 0; gy < Math.ceil(height / plankH); gy++) {
      const shift = (gy % 2) * 110;
      ctx.fillStyle = gy % 2 === 0 ? '#382f22' : '#30281c';
      ctx.fillRect(0, gy * plankH, width, plankH);
      ctx.strokeStyle = 'rgba(14, 11, 7, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0, gy * plankH, width, plankH);

      // Plank vertical joints
      for (let px = shift; px < width; px += 220) {
        ctx.beginPath();
        ctx.moveTo(px, gy * plankH);
        ctx.lineTo(px, (gy + 1) * plankH);
        ctx.stroke();
      }
    }

    // Central square meditation mandala platform
    const padSize = 340;
    ctx.fillStyle = '#423624';
    ctx.fillRect(cx - padSize / 2, cy - padSize / 2, padSize, padSize);
    ctx.strokeStyle = '#e8bd63';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - padSize / 2, cy - padSize / 2, padSize, padSize);
    ctx.strokeStyle = 'rgba(232, 189, 99, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - padSize / 2 + 14, cy - padSize / 2 + 14, padSize - 28, padSize - 28);

    // Antiquated brass and monastic timber border
    ctx.strokeStyle = '#141009';
    ctx.lineWidth = 22;
    ctx.strokeRect(margin - 11, margin - 11, width - margin * 2 + 22, height - margin * 2 + 22);
    ctx.strokeStyle = '#e8bd63';
    ctx.lineWidth = 3;
    ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    return;
  }

  // Default / Ch 1: 苍岳问剑台 — High cliffside octagonal stone court
  ctx.fillStyle = arena.tileA;
  ctx.fillRect(0, 0, width, height);

  const tile = 92;
  for (let gy = 0; gy < Math.ceil(height / tile); gy++) {
    for (let gx = 0; gx < Math.ceil(width / tile); gx++) {
      const checker = (gx + gy) % 2 === 0;
      const hash = ((gx * 73 + gy * 151) & 255) / 255;
      ctx.fillStyle = checker ? arena.tileA : arena.tileB;
      ctx.fillRect(gx * tile, gy * tile, tile, tile);

      if (hash > 0.62) {
        ctx.fillStyle = 'rgba(242, 235, 220, 0.036)';
        ctx.fillRect(gx * tile + 4, gy * tile + 4, tile - 8, tile - 8);
      } else if (hash < 0.25) {
        ctx.fillStyle = 'rgba(10, 14, 13, 0.06)';
        ctx.fillRect(gx * tile + 4, gy * tile + 4, tile - 8, tile - 8);
      }

      ctx.strokeStyle = 'rgba(12, 18, 16, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx * tile + 0.5, gy * tile + 0.5, tile - 1, tile - 1);
    }
  }

  // Central Bagua Martial Duel Circle inlaid in stone
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(207, 160, 65, 0.26)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 225, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(242, 235, 220, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 198, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(207, 160, 65, 0.28)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 182, Math.sin(a) * 182);
    ctx.lineTo(Math.cos(a) * 214, Math.sin(a) * 214);
    ctx.stroke();
  }
  ctx.restore();

  // Courtyard outer balustrade wall
  ctx.strokeStyle = arena.borderInk;
  ctx.lineWidth = 18;
  ctx.strokeRect(margin - 9, margin - 9, width - margin * 2 + 18, height - margin * 2 + 18);
  ctx.strokeStyle = 'rgba(207, 160, 65, 0.36)';
  ctx.lineWidth = 2;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  // Corner brass mounts
  const corners = [
    [margin, margin],
    [width - margin, margin],
    [margin, height - margin],
    [width - margin, height - margin],
  ];
  for (const [x, y] of corners) {
    ctx.fillStyle = '#25312e';
    ctx.strokeStyle = arena.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawArenaCenterpiece(
  ctx: CanvasRenderingContext2D,
  arena: ArenaTheme,
  time: number
): void {
  const cx = arena.width * 0.5;
  const cy = arena.height * 0.5;
  ctx.save();
  ctx.translate(cx, cy);

  if (arena.id === 'peach_blossom') {
    // Soft rotating lotus crest on garden clearing
    ctx.globalAlpha = 0.16;
    ctx.rotate(time * 0.02);
    ctx.fillStyle = '#f2a5b6';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.ellipse(0, -48, 16, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8bd63';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (arena.id === 'juxian_hall') {
    // Ornate golden dragon-seal medallion at hall crossroads
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = '#e8bd63';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-time * 0.012);
    ctx.strokeStyle = '#cfa041';
    ctx.lineWidth = 3;
    ctx.strokeRect(-54, -54, 108, 108);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-54, -54, 108, 108);
  } else if (arena.id === 'bright_summit') {
    // Sacred Eternal Flame sun-wheel rotating on floor
    const pulse = 0.85 + Math.sin(time * 2.6) * 0.15;
    const r = 132 * pulse;
    const glow = getRadialGlowSprite('sun_wheel', 256, [
      [0, 'rgba(248, 196, 86, 0.28)'],
      [0.6, 'rgba(218, 118, 42, 0.10)'],
      [1, 'rgba(218, 118, 42, 0)'],
    ]);
    ctx.drawImage(glow, -r, -r, r * 2, r * 2);

    ctx.rotate(time * 0.045);
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#f2c652';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 94, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(14, -92);
      ctx.lineTo(-14, -92);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (arena.id === 'black_wood_cliff') {
    // Sun-and-moon crest with radiating crimson needle rays
    ctx.rotate(-time * 0.025);
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#e63956';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Crescent moon cutout
    ctx.fillStyle = '#ff859d';
    ctx.beginPath();
    ctx.arc(0, 0, 52, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.bezierCurveTo(24, 28, 24, -28, 0, -52);
    ctx.fill();

    // Radiating silver embroidery rays
    ctx.strokeStyle = '#f2ebdc';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(0, -96);
      ctx.stroke();
    }
  } else if (arena.id === 'shaolin_pavilion') {
    // Sacred golden Dharmachakra (八辐法印金轮)
    const pulse = 0.92 + Math.sin(time * 2.2) * 0.08;
    ctx.rotate(time * 0.02);
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 108 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 78 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // 8 spokes
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, -108 * pulse);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8bd63';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Huashan rotating Taiji
    ctx.rotate(time * 0.015);
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#f2ebdc';
    ctx.beginPath();
    ctx.arc(0, 0, 118, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.arc(0, 59, 59, Math.PI * 0.5, -Math.PI * 0.5, true);
    ctx.arc(0, -59, 59, Math.PI * 0.5, -Math.PI * 0.5, false);
    ctx.fill();

    ctx.fillStyle = '#111715';
    ctx.beginPath();
    ctx.arc(0, 0, 118, Math.PI * 0.5, -Math.PI * 0.5);
    ctx.arc(0, -59, 59, -Math.PI * 0.5, Math.PI * 0.5, true);
    ctx.arc(0, 59, 59, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.fill();
  }

  ctx.restore();
}

function drawPeachDock(ctx: CanvasRenderingContext2D, dockX: number, dockY: number): void {
  const dockW = 166;
  const dockH = 92;
  ctx.save();
  // Soft water shadow
  ctx.fillStyle = 'rgba(10, 18, 16, 0.36)';
  ctx.fillRect(dockX + 6, dockY + 8, dockW, dockH);
  // Timber planks
  ctx.fillStyle = '#6c4b31';
  ctx.fillRect(dockX, dockY, dockW, dockH);
  ctx.strokeStyle = '#241810';
  ctx.lineWidth = 2.8;
  ctx.strokeRect(dockX, dockY, dockW, dockH);
  ctx.strokeStyle = 'rgba(28, 18, 12, 0.46)';
  ctx.lineWidth = 2;
  for (let p = 1; p < 10; p++) {
    ctx.beginPath();
    ctx.moveTo(dockX + p * (dockW / 10), dockY);
    ctx.lineTo(dockX + p * (dockW / 10), dockY + dockH);
    ctx.stroke();
  }
  // Longitudinal side rails + mooring posts
  ctx.fillStyle = '#4e3522';
  ctx.fillRect(dockX, dockY + 6, dockW, 5);
  ctx.fillRect(dockX, dockY + dockH - 11, dockW, 5);
  for (const [px, py] of [
    [dockX + 6, dockY + 6],
    [dockX + 6, dockY + dockH - 6],
    [dockX + dockW - 6, dockY + 6],
    [dockX + dockW - 6, dockY + dockH - 6],
  ]) {
    ctx.fillStyle = '#3b2617';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  time: number
): void {
  ctx.save();
  ctx.fillStyle = '#182b2e';
  ctx.strokeStyle = '#6f7e77';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Water ripples
  ctx.strokeStyle = 'rgba(168, 224, 214, 0.24)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.4 + i * 0.33) % 1;
    ctx.globalAlpha = (1 - phase) * 0.45;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * (0.2 + phase * 0.65), ry * (0.2 + phase * 0.65), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lily pads
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#2e5c4a';
  const pads = [
    [x - 42, y - 55, 18],
    [x + 36, y + 40, 22],
    [x - 18, y + 70, 15],
  ];
  for (const [px, py, pr] of pads) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0.3, Math.PI * 2 - 0.1);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawQiyuStele(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  available: boolean,
  near: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft golden aura beneath stele if available
  if (available) {
    const pulse = 0.72 + Math.sin(time * 3.1) * 0.28;
    const r = 68 * pulse;
    const glow = getRadialGlowSprite('qiyu_stele', 160, [
      [0, 'rgba(232, 189, 99, 0.48)'],
      [0.55, 'rgba(83, 181, 151, 0.18)'],
      [1, 'rgba(232, 189, 99, 0)'],
    ]);
    ctx.drawImage(glow, -r, -r, r * 2, r * 2);
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 14, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base pedestal
  ctx.fillStyle = '#384642';
  ctx.strokeStyle = '#141c1a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-24, -6, 48, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Stele tablet
  ctx.fillStyle = available ? '#526862' : '#323c3a';
  ctx.beginPath();
  ctx.roundRect(-17, -46, 34, 48, [12, 12, 3, 3]);
  ctx.fill();
  ctx.stroke();

  // Glowing carved glyph lines
  ctx.strokeStyle = available ? '#f2d07c' : '#65706c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -10);
  ctx.moveTo(-7, -26);
  ctx.lineTo(7, -26);
  ctx.moveTo(-6, -18);
  ctx.lineTo(6, -18);
  ctx.stroke();

  if (near) {
    ctx.fillStyle = available ? '#f2ebdc' : '#96a19c';
    ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      available ? '[E] 探寻奇遇' : '本图奇遇已探寻',
      0,
      -58 + (available ? Math.sin(time * 4) * 3 : 0)
    );
  }
  ctx.restore();
}

function drawTelegraph(ctx: CanvasRenderingContext2D, e: ActorEntity, time: number): void {
  const pulse = 0.7 + Math.sin(time * 24) * 0.3;
  // Estimate normalized windup urgency so players can read exact parry timing
  const imminent = e.phaseTimer <= 0.22;
  const ringRatio = Math.max(0.18, Math.min(1, e.phaseTimer / 0.55));
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.telegraphType === 'ultimate') {
    const rad = e.telegraphRadius ?? 195;
    ctx.fillStyle = `rgba(232, 189, 99, ${0.18 * pulse})`;
    ctx.strokeStyle = `rgba(255, 214, 102, ${0.95 * pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shrinking inner timing ring converges as impact nears
    ctx.strokeStyle = imminent ? 'rgba(255, 244, 196, 0.95)' : `rgba(223, 77, 63, ${0.88 * pulse})`;
    ctx.setLineDash(imminent ? [] : [12, 8]);
    ctx.lineWidth = imminent ? 3.5 : 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, rad * (0.35 + ringRatio * 0.62), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (e.bossUltimateName) {
      ctx.font = 'bold 16px "Ma Shan Zheng", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(18, 12, 10, 0.96)';
      ctx.lineWidth = 4;
      ctx.strokeText(`绝招 · ${e.bossUltimateName}`, 0, -e.radius - 28);
      ctx.fillStyle = '#ffe082';
      ctx.fillText(`绝招 · ${e.bossUltimateName}`, 0, -e.radius - 28);
    }
  } else if (e.telegraphType === 'charge') {
    const a = e.telegraphTargetAngle ?? e.facing;
    const len = e.telegraphLength ?? 240;
    const halfW = e.radius * 0.85;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = imminent ? `rgba(255, 92, 68, ${0.3 * pulse})` : `rgba(218, 72, 54, ${0.22 * pulse})`;
    ctx.strokeStyle = imminent ? 'rgba(255, 240, 175, 0.96)' : `rgba(255, 195, 98, ${0.85 * pulse})`;
    ctx.lineWidth = imminent ? 2.6 : 2;
    ctx.fillRect(0, -halfW, len, halfW * 2);
    ctx.strokeRect(0, -halfW, len, halfW * 2);
    // Directional marching chevrons along the rush corridor
    const offset = (time * 180) % 48;
    ctx.strokeStyle = imminent ? 'rgba(255, 244, 196, 0.9)' : 'rgba(255, 210, 125, 0.62)';
    ctx.lineWidth = 2;
    for (let cx = 24 + offset; cx < len - 14; cx += 48) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, -halfW * 0.45);
      ctx.lineTo(cx + 4, 0);
      ctx.lineTo(cx - 8, halfW * 0.45);
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.telegraphType === 'ranged') {
    const a = e.telegraphTargetAngle ?? e.facing;
    ctx.save();
    ctx.rotate(a);
    ctx.strokeStyle = imminent ? 'rgba(255, 232, 160, 0.95)' : `rgba(244, 108, 92, ${0.72 * pulse})`;
    ctx.setLineDash(imminent ? [] : [8, 6]);
    ctx.lineWidth = imminent ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(360, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else {
    const rad = e.telegraphRadius ?? 88;
    ctx.fillStyle = imminent ? `rgba(255, 86, 62, ${0.28 * pulse})` : `rgba(209, 62, 48, ${0.19 * pulse})`;
    ctx.strokeStyle = imminent ? 'rgba(255, 236, 168, 0.96)' : `rgba(255, 130, 96, ${0.88 * pulse})`;
    ctx.lineWidth = imminent ? 3.2 : 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shrinking concentric ring cues the exact parry/dodge moment
    ctx.strokeStyle = imminent ? 'rgba(255, 248, 208, 0.92)' : 'rgba(255, 200, 120, 0.52)';
    ctx.lineWidth = imminent ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, rad * ringRatio, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp 4-point parry-timing glint star above enemy just before strike lands
  if (imminent) {
    const glintY = -e.radius - (e.telegraphType === 'ultimate' && e.bossUltimateName ? 50 : 22);
    const arm = 10 + Math.sin(time * 42) * 3;
    ctx.save();
    ctx.translate(0, glintY);
    ctx.fillStyle = e.telegraphType === 'ultimate' ? '#ffe082' : '#fff3cc';
    ctx.strokeStyle = '#d93d2e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(arm * 0.28, -arm * 0.28);
    ctx.lineTo(arm, 0);
    ctx.lineTo(arm * 0.28, arm * 0.28);
    ctx.lineTo(0, arm);
    ctx.lineTo(-arm * 0.28, arm * 0.28);
    ctx.lineTo(-arm, 0);
    ctx.lineTo(-arm * 0.28, -arm * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawActor(
  ctx: CanvasRenderingContext2D,
  a: ActorEntity,
  time: number,
  isSelf: boolean,
  arena: ArenaTheme
): void {
  ctx.save();

  const deathAlpha = a.dead ? Math.max(0, a.deathTimer / 0.45) : 1;
  ctx.globalAlpha = a.isPhantomClone ? deathAlpha * 0.62 : deathAlpha;

  // Flowing silk sash trail (world-space Verlet ribbon)
  if (a.silk.length >= 2) {
    ctx.save();
    ctx.strokeStyle = a.colorAccent;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < a.silk.length - 1; i++) {
      const p0 = a.silk[i];
      const p1 = a.silk[i + 1];
      ctx.lineWidth = Math.max(1.5, (a.archetype === 'elder_boss' ? 8.5 : 6.5) - i * 1.0);
      ctx.globalAlpha = deathAlpha * Math.max(0.18, 0.85 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(a.x, a.y);

  // Perspective-projected 2.5D ground aura rings (hug stone floor instead of flat sticker circles)
  if (isSelf) {
    const riposteReady = a.parrySuccessTimer > 0;
    ctx.save();
    ctx.translate(0, 10);
    ctx.scale(1, 0.54);
    ctx.strokeStyle =
      a.phase === 'parry' || riposteReady
        ? 'rgba(255, 224, 132, 0.9)'
        : 'rgba(83, 181, 151, 0.48)';
    ctx.lineWidth = a.phase === 'parry' ? 4.2 : riposteReady ? 3.4 : 2.1;
    const pulsePad = riposteReady ? Math.sin(time * 16) * 2.5 : 0;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      a.radius + (a.phase === 'parry' ? 13 : riposteReady ? 11.5 + pulsePad : 8),
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  } else if (a.archetype === 'elder_boss' && a.bossEnraged && !a.dead) {
    ctx.save();
    ctx.translate(0, 10);
    ctx.scale(1, 0.54);
    ctx.strokeStyle = a.colorAccent;
    ctx.globalAlpha = 0.52 + Math.sin(time * 8) * 0.22;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, a.radius + 12 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if ((a.counterFlashTimer ?? 0) > 0 && !a.dead) {
    ctx.save();
    ctx.translate(0, 10);
    ctx.scale(1, 0.54);
    ctx.strokeStyle = '#ffd978';
    ctx.globalAlpha = 0.72 + Math.sin(time * 24) * 0.22;
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, a.radius + 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if ((a.burnTimer ?? 0) > 0 && !a.dead) {
    ctx.save();
    ctx.translate(0, 10);
    ctx.scale(1, 0.54);
    ctx.strokeStyle = 'rgba(244, 118, 42, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, a.radius + 7 + Math.sin(time * 18) * 1.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if ((a.slowTimer ?? 0) > 0 && !a.dead) {
    ctx.save();
    ctx.translate(0, 10);
    ctx.scale(1, 0.54);
    ctx.strokeStyle = 'rgba(103, 212, 179, 0.75)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, a.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Three-layer grounding shadow: projected silhouette + soft AO pool + tight sole contact crease
  const spriteKey = resolveActorSpriteKey(a);
  const facingRight = Math.cos(a.facing) >= 0;
  const elev = Math.max(0, a.z ?? 0);
  const shadowScale = Math.max(0.46, 1 - elev * 0.0082);
  const shadowAlpha = Math.max(0.18, 0.64 * (1 - elev * 0.0075));
  const actorAo = getRadialGlowSprite('actor_ao_soft', 128, [
    [0, 'rgba(6, 10, 10, 0.86)'],
    [0.48, 'rgba(8, 12, 12, 0.44)'],
    [1, 'rgba(8, 12, 12, 0)'],
  ]);

  if (!a.dead) {
    const castParams = computeCastShadowParams(
      elev,
      a.visualTilt ?? 0,
      a.archetype === 'elder_boss'
    );
    const shadowRight = a.turnTorsoRight ?? facingRight;
    drawWuxiaCastShadow(ctx, spriteKey, {
      x: castParams.offsetX + (a.visualOffsetX ?? 0) * 0.4,
      y: castParams.offsetY,
      facingRight: shadowRight,
      scaleX: castParams.scaleX * (a.turnScaleX ?? 1),
      scaleY: castParams.scaleY,
      skewX: castParams.skewX + (a.turnSkewX ?? 0) * 0.5,
      alpha: castParams.alpha,
      shadowColor: arena.borderInk || '#0d1312',
    });
  }

  ctx.save();
  ctx.globalAlpha *= shadowAlpha;
  ctx.drawImage(
    actorAo,
    -a.radius * 1.48 * shadowScale - 2,
    12 - a.radius * 0.6 * shadowScale,
    a.radius * 2.96 * shadowScale,
    a.radius * 1.2 * shadowScale
  );
  ctx.restore();

  // Tight dark boot-contact occlusion crease right beneath the stance
  if (elev < 14 && !a.dead) {
    const contactAlpha = 0.56 * (1 - elev / 14);
    ctx.save();
    ctx.globalAlpha *= contactAlpha;
    ctx.fillStyle = '#070b0a';
    ctx.beginPath();
    ctx.ellipse((a.visualOffsetX ?? 0) * 0.5, 11.5, a.radius * 0.68, a.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Squash-and-stretch + elevation + blended stride bob + dynamic lean tilt + KO topple
  const speedNow = Math.hypot(a.vx, a.vy);
  const isMoving = speedNow > 18;
  const walkFrame: 0 | 1 = isMoving && Math.sin(a.walkPhase) >= 0 ? 1 : 0;
  const bob =
    a.visualOffsetY !== undefined
      ? 0
      : a.visualBob !== undefined
        ? a.visualBob
        : isMoving
          ? Math.abs(Math.sin(a.walkPhase)) * -3.5
          : Math.sin(time * 2.5 + a.x) * 1.1;
  const poseOffsetX = a.visualOffsetX ?? 0;
  const poseOffsetY = a.visualOffsetY ?? 0;

  // Subtle flowing ink/robe movement wisps behind briskly moving characters
  if (!a.dead && speedNow > 90 && elev <= 12) {
    const moveAng = Math.atan2(a.vy, a.vx);
    const tailLen = Math.min(28, 10 + (speedNow - 90) * 0.09);
    const backX = -Math.cos(moveAng);
    const backY = -Math.sin(moveAng);
    const perpX = -backY;
    const perpY = backX;
    const flutter = Math.sin(time * 16 + a.walkPhase * 1.4) * 3.5;
    ctx.save();
    ctx.strokeStyle = a.isPlayer ? 'rgba(232, 224, 200, 0.28)' : 'rgba(205, 194, 174, 0.16)';
    ctx.lineCap = 'round';
    ctx.lineWidth = a.isPlayer ? 2.1 : 1.4;
    ctx.beginPath();
    ctx.moveTo(perpX * 8, -14 + perpY * 4);
    ctx.quadraticCurveTo(
      backX * tailLen * 0.55 + perpX * (9 + flutter * 0.6),
      -10 + backY * tailLen * 0.45,
      backX * tailLen + perpX * (6 + flutter),
      -4 + backY * tailLen * 0.65
    );
    ctx.moveTo(-perpX * 7, -6 - perpY * 3);
    ctx.quadraticCurveTo(
      backX * tailLen * 0.45 - perpX * (8 - flutter * 0.5),
      -2 + backY * tailLen * 0.35,
      backX * tailLen * 0.85 - perpX * (5 - flutter),
      4 + backY * tailLen * 0.55
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(poseOffsetX, bob + poseOffsetY - elev);
  if (a.dead) {
    ctx.rotate((1 - deathAlpha) * 1.4);
  }
  ctx.scale(
    a.squashX * (a.visualScaleX ?? 1),
    a.squashY * (a.visualScaleY ?? 1)
  );

  // Parry shield aura arc
  if (a.phase === 'parry') {
    ctx.save();
    ctx.rotate(a.facing);
    ctx.strokeStyle = '#ffd978';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -18, a.radius + 22, -1.25, 1.25);
    ctx.stroke();
    ctx.restore();
  }

  // Primary illustrated wuxia character sprite (with pixel-sprite fallback during decode)
  const dirSign = facingRight ? 1 : -1;
  let tilt = a.visualTilt;
  if (tilt === undefined) {
    tilt = isMoving ? Math.sin(a.walkPhase) * 0.045 : 0;
    if (a.phase === 'windup') tilt = -0.16 * dirSign;
    else if (a.phase === 'active') tilt = 0.2 * dirSign;
    else if (a.phase === 'stunned') tilt = Math.sin(time * 18) * 0.08;
  }

  // Delicate tapered blade glint behind shoulder during windup
  if (a.phase === 'windup' && !a.dead) {
    ctx.save();
    const glintAlpha = 0.48 + Math.sin(time * 32) * 0.18;
    const gStart = facingRight ? Math.PI * 0.92 : -0.42;
    const gEnd = facingRight ? Math.PI * 1.48 : 0.18;
    drawTaperedArcCrescent(
      ctx,
      -dirSign * 12,
      -26,
      23,
      gStart,
      gEnd,
      4.2,
      a.isPlayer ? a.bladeColor : '#ff8e7a',
      glintAlpha,
      0.2
    );
    drawTaperedArcCrescent(
      ctx,
      -dirSign * 12,
      -26,
      24.5,
      gStart + (gEnd - gStart) * 0.25,
      gEnd,
      1.9,
      '#fffef5',
      glintAlpha * 0.9,
      0.1
    );
    ctx.restore();
  }

  const phaseTotal = Math.max(0.05, a.visualPhaseTotal ?? 0.14);
  const phaseProgress =
    a.phase === 'idle' ? 0 : Math.max(0, Math.min(1, 1 - a.phaseTimer / phaseTotal));
  const refSpeed = isSelf ? 260 : 210;
  const weaponKind: WeaponVisualKind =
    spriteKey === 'sect_gaibang'
      ? 'staff'
      : spriteKey.includes('charger') || a.archetype === 'elder_boss'
        ? 'sabre'
        : 'sword';
  const rig = computeActorRigPose({
    phase: a.phase,
    phaseProgress,
    comboStep: a.comboStep,
    facingRight,
    speedRatio: speedNow / refSpeed,
    vxRatio: Math.max(-1, Math.min(1, a.vx / (refSpeed * 1.25))),
    vyRatio: Math.max(-1, Math.min(1, a.vy / (refSpeed * 1.25))),
    walkPhase: a.walkPhase,
    moveBlend: a.moveBlend ?? (isMoving ? 1 : 0),
    isDashing: (a.dashTimer ?? 0) > 0,
    isAirborne: elev > 2.5,
    isDiving: Boolean(a.isDiving),
    worldTime: time,
    seedOffset: a.x * 0.017 + (a.isPlayer ? 0 : 1.7),
    hitFlashActive: a.hitFlashTimer > 0,
    isPlayer: Boolean(a.isPlayer),
    isBoss: a.archetype === 'elder_boss',
  });

  const headRight = a.turnHeadRight ?? facingRight;
  const torsoRight = a.turnTorsoRight ?? facingRight;
  const hemRight = a.turnHemRight ?? facingRight;
  const drewArt = drawArticulatedWuxiaSprite(ctx, spriteKey, rig, {
    facingRight: torsoRight,
    headFacingRight: headRight,
    torsoFacingRight: torsoRight,
    hemFacingRight: hemRight,
    turnPulse: a.turnPulse ?? 0,
    turnSkewX: a.turnSkewX ?? 0,
    turnScaleX: a.turnScaleX ?? 1,
    turnScaleY: a.turnScaleY ?? 1,
    turnDir: a.turnDir,
    flashWhite: a.hitFlashTimer > 0,
    ambientTint: arena.mistColor || arena.tileA,
    ambientAlpha: isSelf ? 0.14 : 0.2,
    weaponKind,
    bladeColor: a.bladeColor,
    accentColor: a.colorAccent,
  });

  // Tapered calligraphic motion smear during active strike frames
  if (drewArt && a.phase === 'active' && !a.dead) {
    ctx.save();
    const arc = a.visualPoseArc ?? 'cross';
    const smearColor = a.hitFlashTimer > 0 ? '#fffbe8' : a.bladeColor;
    if (arc === 'overhead') {
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 14, -52,
        dirSign * 28, -32,
        dirSign * 31, 4,
        5.5, smearColor, 0.72
      );
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 10, -48,
        dirSign * 30, -30,
        dirSign * 32, 3,
        2.2, '#ffffff', 0.82
      );
    } else if (arc === 'rising') {
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 16, -2,
        dirSign * 19, -24,
        dirSign * 31, -50,
        5.2, smearColor, 0.72
      );
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 12, -4,
        dirSign * 21, -24,
        dirSign * 32, -49,
        2.1, '#ffffff', 0.82
      );
    } else if (arc === 'spin') {
      // Twin tapered orbital wisps around the waist for spinning finishers
      ctx.save();
      ctx.translate(0, -23);
      ctx.scale(1, 0.34);
      drawTaperedArcCrescent(ctx, 0, 0, 42, -Math.PI * 0.28, Math.PI * 0.88, 12, smearColor, 0.78, 0.72);
      drawTaperedArcCrescent(ctx, 0, 0, 44, Math.PI * 0.02, Math.PI * 0.88, 5, '#ffffff', 0.9, 0.8);
      drawTaperedArcCrescent(ctx, 0, 0, 35, Math.PI * 0.9, Math.PI * 1.92, 9, smearColor, 0.56, 0.7);
      ctx.restore();
    } else {
      // Curved diagonal waist-height cross sweep instead of a flat straight line
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 18, -32,
        dirSign * 14, -22,
        dirSign * 34, -15,
        4.6, smearColor, 0.65
      );
      drawTaperedQuadCrescent(
        ctx,
        -dirSign * 8, -29,
        dirSign * 16, -21,
        dirSign * 35, -14.5,
        2.0, '#ffffff', 0.82
      );
    }
    ctx.restore();
  }

  if (!drewArt) {
    drawPixelSprite(ctx, spriteKey, {
      x: 0,
      y: 8,
      facingRight,
      frame: walkFrame,
      flashWhite: a.hitFlashTimer > 0,
      scaleMult: a.archetype === 'elder_boss' ? 1.06 : 1.0,
    });

    // Fallback weapon while bitmap decodes
    ctx.save();
    let weaponOffset = 0.52;
    if (a.phase === 'windup') weaponOffset = -1.18;
    else if (a.phase === 'active') weaponOffset = a.comboStep % 2 === 0 ? 1.55 : -1.55;
    else if (a.phase === 'parry') weaponOffset = 0;
    ctx.translate(Math.cos(a.facing) * 7, Math.sin(a.facing) * 4 - 2);
    ctx.rotate(a.facing + weaponOffset);
    ctx.strokeStyle = '#121817';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.radius * 0.45, 0);
    ctx.lineTo(a.radius + 42, 0);
    ctx.stroke();
    ctx.strokeStyle = a.hitFlashTimer > 0 ? '#ffffff' : a.bladeColor;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Stunned posture-break indicator stars
  if (a.phase === 'stunned' && !a.dead) {
    ctx.strokeStyle = '#ffd978';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ang = time * 5.2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 18, -a.radius - 14 + Math.sin(ang) * 5, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // World-space compact HP bar cleanly positioned above illustrated character head
  if (!isSelf && !a.dead && a.archetype !== 'elder_boss') {
    const bw = a.isRemote ? 46 : 38;
    const bh = 4.5;
    const assetSpec = WUXIA_SPRITE_ASSETS[spriteKey];
    const by = -(assetSpec.worldHeight * assetSpec.anchorY) + 4;
    ctx.fillStyle = 'rgba(12, 16, 15, 0.78)';
    ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
    const ratio = Math.max(0, Math.min(1, a.hp / Math.max(1, a.maxHp)));
    ctx.fillStyle = a.isRemote ? '#53b597' : '#d64538';
    ctx.fillRect(-bw / 2, by, bw * ratio, bh);

    if (a.isRemote) {
      ctx.fillStyle = '#f2ebdc';
      ctx.font = 'bold 11px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.name, 0, by - 5);
    }
  }

  // Chat / taunt bubble
  if (a.emoteText && (a.emoteTimer ?? 0) > 0) {
    ctx.fillStyle = 'rgba(242, 235, 220, 0.94)';
    ctx.strokeStyle = '#17201e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-48, -a.radius - 46, 96, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#17201e';
    ctx.font = '11px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.emoteText.slice(0, 10), 0, -a.radius - 31);
  }

  ctx.restore();
}

function drawGroundWaves(ctx: CanvasRenderingContext2D, waves: GroundWave[]): void {
  ctx.save();
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    const progress = Math.max(0, Math.min(1, w.radius / Math.max(1, w.maxRadius)));
    const alpha = Math.max(0.15, (1 - progress * 0.72) * 0.92);
    // Outer warning band
    ctx.globalAlpha = alpha * 0.38;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = w.thickness * 1.45;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Sharp glowing ring edge
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff1c9';
    ctx.lineWidth = Math.max(2.5, w.thickness * 0.32);
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle dashed inner rim hinting "jump over this ground wave"
    ctx.globalAlpha = alpha * 0.65;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(w.x, w.y, Math.max(6, w.radius - w.thickness * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawBaguaArrays(ctx: CanvasRenderingContext2D, arrays: BaguaArrayEffect[], time: number): void {
  ctx.save();
  for (let i = 0; i < arrays.length; i++) {
    const b = arrays[i];
    const fade = Math.min(1, b.life / 0.45);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rotation);

    ctx.globalAlpha = fade * 0.14;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = fade * 0.72;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = fade * 0.55;
    ctx.strokeStyle = '#e8fcef';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Eight trigram ticks around outer ring
    for (let k = 0; k < 8; k++) {
      const ang = (Math.PI * 2 * k) / 8;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#e8fcef';
      ctx.globalAlpha = fade * (0.45 + Math.sin(time * 8 + k) * 0.18);
      ctx.fillRect(b.radius * 0.78, -6, 3, 12);
      ctx.fillRect(b.radius * 0.85, -6, 3, 12);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  const angle = Math.atan2(p.vy, p.vx);
  ctx.rotate(angle);

  if (p.kind === 'qi_wave') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8, 0, p.radius * 1.4, -0.95, 0.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-8, 0, p.radius * 1.4, -0.7, 0.7);
    ctx.stroke();
  } else {
    // Spinning dart / throwing star
    ctx.rotate(time * 16);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#121817';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -p.radius);
    ctx.lineTo(p.radius * 0.4, 0);
    ctx.lineTo(p.radius, 0);
    ctx.lineTo(0, p.radius * 0.4);
    ctx.lineTo(0, p.radius);
    ctx.lineTo(-p.radius * 0.4, 0);
    ctx.lineTo(-p.radius, 0);
    ctx.lineTo(0, -p.radius * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawTaperedArcCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  maxWidth: number,
  fill: string,
  alpha: number,
  peakPos = 0.72,
  segments = 16
): void {
  const span = endAngle - startAngle;
  if (Math.abs(span) < 0.04 || maxWidth <= 0.2 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();

  // Outer edge forward from tail (width 0) -> belly -> razor tip (width 0)
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const ang = startAngle + span * u;
    const profile =
      u < peakPos
        ? Math.sin((u / Math.max(peakPos, 0.001)) * (Math.PI * 0.5))
        : Math.cos(((u - peakPos) / Math.max(1 - peakPos, 0.001)) * (Math.PI * 0.5));
    const halfW = maxWidth * 0.5 * Math.pow(Math.max(0, profile), 0.78);
    const r = radius + halfW * 0.62;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  // Inner edge backward to close razor crescent
  for (let i = segments; i >= 0; i--) {
    const u = i / segments;
    const ang = startAngle + span * u;
    const profile =
      u < peakPos
        ? Math.sin((u / Math.max(peakPos, 0.001)) * (Math.PI * 0.5))
        : Math.cos(((u - peakPos) / Math.max(1 - peakPos, 0.001)) * (Math.PI * 0.5));
    const halfW = maxWidth * 0.5 * Math.pow(Math.max(0, profile), 0.78);
    const r = radius - halfW * 0.38;
    ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTaperedQuadCrescent(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  maxWidth: number,
  fill: string,
  alpha: number,
  segments = 12
): void {
  if (maxWidth <= 0.2 || alpha <= 0.01) return;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const inv = 1 - u;
    const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
    const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
    const tx = 2 * inv * (cx - x0) + 2 * u * (x1 - cx);
    const ty = 2 * inv * (cy - y0) + 2 * u * (y1 - cy);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const w = maxWidth * 0.5 * Math.sin(u * Math.PI);
    left.push([x + nx * w, y + ny * w]);
    right.push([x - nx * w, y - ny * w]);
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSlashArc(ctx: CanvasRenderingContext2D, s: SlashArcEffect): void {
  const t = Math.max(0, Math.min(1, 1 - s.life / s.maxLife));
  const easeOut = 1 - Math.pow(1 - t, 3);
  const alpha = Math.max(0, (1 - Math.pow(t, 1.55)) * 0.96);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.globalAlpha = alpha;

  const half = s.arcSpread * 0.5;
  const sweepSpan = s.arcSpread;
  // Crisp fast leading edge sweeping quickly, with calligraphic ink tail trailing behind
  const headProg = Math.min(1, t * 4.4);
  const tailProg = Math.max(0, (t - 0.1) * 1.12);
  const start = -half + sweepSpan * tailProg * 0.78;
  const end = -half + sweepSpan * (0.28 + 0.72 * (1 - Math.pow(1 - headProg, 3)));
  if (end <= start + 0.05) {
    ctx.restore();
    return;
  }
  const radScale = 0.9 + easeOut * 0.09;
  const widthDecay = 1 - t * 0.52;
  const baseR = s.radius * radScale;
  const inkW = (s.isHeavy ? 26 : 17.5) * widthDecay;
  const colorW = (s.isHeavy ? 18 : 12) * widthDecay;
  const edgeW = (s.isHeavy ? 6.5 : 4.2) * (1 - t * 0.58);

  // 1) Tapered outer ink brush feather (gives authentic guochao silhouette without chunky round caps)
  drawTaperedArcCrescent(ctx, 0, 0, baseR - 2.2, start, end, inkW, 'rgba(18, 24, 23, 0.72)', 0.9, 0.74, 20);

  // 2) Primary tapered sect qi / blade crescent
  drawTaperedArcCrescent(ctx, 0, 0, baseR, start + 0.03, end, colorW, s.color, 0.96, 0.76, 20);

  // 3) Razor-sharp white steel glint riding the leading edge
  const edgeStart = Math.max(start + 0.06, end - (end - start) * 0.62);
  drawTaperedArcCrescent(ctx, 0, 0, baseR + 2.8, edgeStart, end + 0.02, edgeW, '#ffffff', 0.96, 0.78, 16);

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, pool: ParticlePool): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < pool.items.length; i++) {
    const p = pool.items[i];
    if (!p.active) continue;
    const ratio = Math.max(0, p.life / p.maxLife);
    const py = p.y - p.z;
    const a = p.alpha * ratio;
    if (a <= 0.01) continue;

    if (p.kind === 'spark') {
      const spd = Math.hypot(p.vx, p.vy);
      const len = Math.max(p.size * 2.2, Math.min(24, spd * 0.052 + p.size * 1.4));
      const invSpd = spd > 1 ? 1 / spd : 1;
      const dx = spd > 1 ? p.vx * invSpd : Math.cos(p.rot);
      const dy = spd > 1 ? (p.vy - p.vz * 0.45) * invSpd : Math.sin(p.rot);
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.2, p.size * 0.72 * ratio);
      ctx.beginPath();
      ctx.moveTo(p.x - dx * len, py - dy * len);
      ctx.lineTo(p.x + dx * (len * 0.25), py + dy * (len * 0.25));
      ctx.stroke();

      // Hot white spark tip
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(0.8, p.size * 0.34 * ratio);
      ctx.beginPath();
      ctx.moveTo(p.x - dx * (len * 0.35), py - dy * (len * 0.35));
      ctx.lineTo(p.x + dx * (len * 0.25), py + dy * (len * 0.25));
      ctx.stroke();
    } else if (p.kind === 'dust') {
      const r = p.size * (1.75 - ratio * 0.75);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.48;
      ctx.beginPath();
      ctx.arc(p.x, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a * 0.34;
      ctx.beginPath();
      ctx.arc(p.x - r * 0.18, py - r * 0.18, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'qi') {
      const r = p.size * (0.45 + ratio * 0.65);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.3;
      ctx.beginPath();
      ctx.arc(p.x, py, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, py, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'petal') {
      const flutter = Math.max(0.28, Math.abs(Math.sin(p.rot)));
      const cos = Math.cos(p.rot * 0.7);
      const sin = Math.sin(p.rot * 0.7);
      const rx = p.size * 1.25;
      const ry = p.size * 0.6 * flutter;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, py, rx, ry, Math.atan2(sin, cos), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'rain') {
      ctx.globalAlpha = a * 0.65;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.size * 0.45);
      ctx.beginPath();
      ctx.moveTo(p.x, py);
      ctx.lineTo(p.x - p.vx * 0.028, py - p.vy * 0.028);
      ctx.stroke();
    } else {
      // Ink drop
      const r = p.size * (0.35 + ratio * 0.65);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFloatingText(ctx: CanvasRenderingContext2D, f: FloatingText): void {
  const ratio = Math.max(0, f.life / f.maxLife);
  const age = Math.max(0, f.maxLife - f.life);
  // Elastic pop-in over the first 0.12s for punchy damage/parry feedback
  let pop = 1;
  if (age < 0.06) {
    pop = 0.72 + (age / 0.06) * 0.56;
  } else if (age < 0.16) {
    pop = 1.28 - ((age - 0.06) / 0.1) * 0.28;
  }
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(pop, pop);
  ctx.globalAlpha = Math.min(1, ratio * 1.45);
  const size = Math.round((f.isCrit ? 26 : 19) * f.scale);
  ctx.font = `${f.isCrit ? '700' : '600'} ${size}px "Ma Shan Zheng", "Noto Serif SC", serif`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(15, 20, 18, 0.92)';
  ctx.lineWidth = 4;
  ctx.strokeText(f.text, 0, 0);
  ctx.fillStyle = f.color;
  ctx.fillText(f.text, 0, 0);
  ctx.restore();
}

function drawQiyuCompass(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: RenderFrameState
): void {
  const pos = computeQiyuCompassPosition({
    targetX: s.arena.qiyuSpot.x,
    targetY: s.arena.qiyuSpot.y,
    cameraX: s.cameraX,
    cameraY: s.cameraY,
    zoom: s.zoom ?? 1,
    width,
    height,
  });
  if (!pos) return;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = 'rgba(20, 29, 27, 0.85)';
  ctx.strokeStyle = '#e8bd63';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, pos.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(pos.angle);
  ctx.fillStyle = '#e8bd63';
  const arrowScale = pos.compactLandscape ? 0.78 : 1;
  ctx.beginPath();
  ctx.moveTo(9 * arrowScale, 0);
  ctx.lineTo(-5 * arrowScale, -5.5 * arrowScale);
  ctx.lineTo(-2 * arrowScale, 0);
  ctx.lineTo(-5 * arrowScale, 5.5 * arrowScale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

let cachedMistSprite: HTMLCanvasElement | null = null;

function getMistSprite(): HTMLCanvasElement {
  if (cachedMistSprite) return cachedMistSprite;
  const size = 480;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const mctx = c.getContext('2d');
  if (mctx) {
    const grad = mctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.5);
    grad.addColorStop(0, 'rgba(242, 235, 220, 0.055)');
    grad.addColorStop(1, 'rgba(242, 235, 220, 0)');
    mctx.fillStyle = grad;
    mctx.fillRect(0, 0, size, size);
  }
  cachedMistSprite = c;
  return c;
}

function drawAmbientMist(ctx: CanvasRenderingContext2D, arena: ArenaTheme, time: number): void {
  const mist = getMistSprite();
  // Ultra-soft low-opacity ground cloud bands drawn beneath actors (cached gradient sprite)
  for (let i = 0; i < 3; i++) {
    const mx = ((time * (10 + i * 4) + i * 520) % (arena.width + 700)) - 350;
    const my = 180 + i * 290;
    ctx.drawImage(mist, mx - 240, my - 240);
  }
}

let cachedVigCanvas: HTMLCanvasElement | null = null;
let cachedVigKey = '';

function getVignetteCanvas(width: number, height: number, rainMood: boolean): HTMLCanvasElement {
  const key = `${width}x${height}:${rainMood ? 1 : 0}`;
  if (cachedVigCanvas && cachedVigKey === key) return cachedVigCanvas;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const gctx = c.getContext('2d');
  if (gctx) {
    const vig = gctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.36,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, rainMood ? 'rgba(8, 14, 18, 0.52)' : 'rgba(10, 16, 14, 0.34)');
    gctx.fillStyle = vig;
    gctx.fillRect(0, 0, width, height);
  }
  cachedVigCanvas = c;
  cachedVigKey = key;
  return c;
}

let cachedLowHpCanvas: HTMLCanvasElement | null = null;
let cachedLowHpKey = '';

function getLowHpWarnCanvas(width: number, height: number): HTMLCanvasElement {
  const key = `${width}x${height}`;
  if (cachedLowHpCanvas && cachedLowHpKey === key) return cachedLowHpCanvas;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const gctx = c.getContext('2d');
  if (gctx) {
    const warn = gctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.28,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.65
    );
    warn.addColorStop(0, 'rgba(185, 56, 44, 0)');
    warn.addColorStop(1, 'rgba(185, 56, 44, 1)');
    gctx.fillStyle = warn;
    gctx.fillRect(0, 0, width, height);
  }
  cachedLowHpCanvas = c;
  cachedLowHpKey = key;
  return c;
}

function drawScreenAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: RenderFrameState
): void {
  // Living foreground petals / ginkgo leaves / embers matched to each painted arena
  drawScreenAmbientMotes(ctx, width, height, s.arena.id, s.time);

  // Cached subtle ink vignette framing the arena
  ctx.drawImage(getVignetteCanvas(width, height, s.rainMood), 0, 0);

  // Critical low HP cinnabar edge warning (cached gradient blit)
  if (s.player.hp > 0 && s.player.hp / s.player.maxHp < 0.3) {
    const pulse = 0.28 + Math.sin(s.time * 7) * 0.14;
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * pulse;
    ctx.drawImage(getLowHpWarnCanvas(width, height), 0, 0);
    ctx.globalAlpha = prevAlpha;
  }

  // Optional Jianghu Night Rain MOD streaks
  if (s.rainMood) {
    ctx.save();
    ctx.strokeStyle = 'rgba(210, 232, 235, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 97 + s.time * 320) % (width + 120)) - 60;
      const ry = ((i * 173 + s.time * 920) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 26);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: RenderFrameState
): void {
  // Hide minimap on short landscape phones so thumb controls stay uncluttered.
  if (height < 520) return;

  const isMobilePortrait = width < 760;
  const mw = isMobilePortrait ? 92 : 132;
  const mh = isMobilePortrait ? 62 : 88;
  const mx = isMobilePortrait ? 14 : width - mw - 18;
  const my = isMobilePortrait ? height - mh - 148 : height - mh - 18;
  const sx = mw / s.arena.width;
  const sy = mh / s.arena.height;

  ctx.save();
  ctx.translate(mx, my);
  ctx.fillStyle = 'rgba(20, 29, 27, 0.82)';
  ctx.strokeStyle = 'rgba(207, 160, 65, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, mw, mh, 6);
  ctx.fill();
  ctx.stroke();

  // Obstacles
  ctx.fillStyle = 'rgba(130, 146, 140, 0.5)';
  for (const obs of s.obstacles) {
    ctx.beginPath();
    ctx.arc(obs.x * sx, obs.y * sy, Math.max(2, obs.radius * sx), 0, Math.PI * 2);
    ctx.fill();
  }

  // Qiyu spot
  if (s.qiyuAvailable) {
    ctx.fillStyle = '#e8bd63';
    ctx.beginPath();
    ctx.arc(s.arena.qiyuSpot.x * sx, s.arena.qiyuSpot.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Enemies
  ctx.fillStyle = '#df4d3f';
  for (const e of s.enemies) {
    if (e.dead) continue;
    ctx.beginPath();
    ctx.arc(e.x * sx, e.y * sy, e.archetype === 'elder_boss' ? 4.2 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Remote players
  ctx.fillStyle = '#6ca6cd';
  for (const rp of s.remotePlayers) {
    ctx.beginPath();
    ctx.arc(rp.x * sx, rp.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Self
  ctx.fillStyle = '#53b597';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(s.player.x * sx, s.player.y * sy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

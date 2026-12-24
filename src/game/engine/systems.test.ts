import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS } from '../data/arenas';
import { aggregateMeridianBonuses, canUnlockMeridian } from '../data/meridians';
import { BUILT_IN_MODS, CUSTOM_MOD_TEMPLATE, validateModJson } from '../data/mods';
import { computeDamage, getDifficultyMultiplier, getNextComboStep } from './combat';
import { compileEffectiveStats } from './modEngine';
import {
  PIXEL_SPRITES,
  PixelSpriteKey,
  resolveActorSpriteKey,
  resolveSectSpriteKey,
} from './pixelSprites';
import { WUXIA_SPRITE_ASSETS } from './wuxiaSprites';
import { createDefaultSave } from './gameLoop';
import { QIYU_EVENTS } from '../data/quests';
import { applyDeathPenalty, DEATH_EQUIPMENT_DROP_CHANCE } from './deathPenalty';
import { hasUsedArenaQiyu, markArenaQiyuUsed, resolveQiyuOutcome } from './qiyu';

test('4-stage combo state machine cycles properly and resets after window expires', () => {
  assert.equal(getNextComboStep(0, 0), 1);
  assert.equal(getNextComboStep(1, 0.5), 2);
  assert.equal(getNextComboStep(3, 0.4), 4);
  assert.equal(getNextComboStep(4, 0.5), 1);
  assert.equal(getNextComboStep(2, 0), 1);
});

test('computeDamage applies combo scaling, crit multiplier, and posture-break stun bonus', () => {
  const base = computeDamage(20, 1.0, 0, false, false);
  const combo = computeDamage(20, 1.0, 10, false, false);
  const critStun = computeDamage(20, 1.0, 10, true, true);
  assert.equal(base, 20);
  assert.ok(combo > base);
  assert.ok(critStun > combo * 2);
});

test('difficulty multiplier ramps across arenas and waves', () => {
  const ch1 = getDifficultyMultiplier(1, 1);
  const ch2 = getDifficultyMultiplier(2, 1);
  const ch3 = getDifficultyMultiplier(3, 1);
  const ch4 = getDifficultyMultiplier(4, 1);
  const late = getDifficultyMultiplier(3, 3);
  assert.equal(ch1.hp, 1);
  assert.ok(ch1.hp < ch2.hp && ch2.hp < ch3.hp && ch3.hp < ch4.hp);
  assert.ok(ch1.damage < ch2.damage && ch2.damage < ch3.damage && ch3.damage < ch4.damage);
  assert.ok(ch1.speed < ch2.speed && ch2.speed < ch3.speed && ch3.speed < ch4.speed);
  assert.ok(late.hp > ch3.hp);
  assert.ok(late.damage > ch3.damage);
});

test('every chapter has a unique boss profile with escalating hp and damage multipliers', () => {
  assert.equal(ARENAS.length, 4);
  const names = new Set(ARENAS.map((a) => a.bossProfile.name));
  const styles = new Set(ARENAS.map((a) => a.bossProfile.style));
  const ultNames = new Set(ARENAS.map((a) => a.bossProfile.ultimateName));
  const ultCallouts = new Set(ARENAS.map((a) => a.bossProfile.ultimateCallout));
  assert.equal(names.size, 4);
  assert.equal(styles.size, 4);
  assert.equal(ultNames.size, 4);
  assert.equal(ultCallouts.size, 4);

  for (const arena of ARENAS) {
    assert.ok(arena.bossProfile.ultimateName.length > 0);
    assert.ok(arena.bossProfile.ultimateCallout.length > 0);
  }

  for (let i = 1; i < ARENAS.length; i += 1) {
    assert.ok(ARENAS[i].bossProfile.hpMult > ARENAS[i - 1].bossProfile.hpMult);
    assert.ok(ARENAS[i].bossProfile.damageMult > ARENAS[i - 1].bossProfile.damageMult);
    assert.ok(ARENAS[i].bossProfile.postureMult > ARENAS[i - 1].bossProfile.postureMult);
  }
});

test('difficulty tiers scale hp, damage, and speed monotonically and start locked at tier 1', () => {
  const t1 = getDifficultyMultiplier(1, 1, 1);
  const t2 = getDifficultyMultiplier(1, 1, 2);
  const t3 = getDifficultyMultiplier(1, 1, 3);
  assert.ok(t1.hp < t2.hp && t2.hp < t3.hp);
  assert.ok(t1.damage < t2.damage && t2.damage < t3.damage);
  assert.ok(t1.speed < t2.speed && t2.speed < t3.speed);

  const def = createDefaultSave();
  assert.equal(def.difficulty, 1);
  assert.equal(def.unlockedDifficulty, 1);
  assert.deepEqual(def.clearedArenaDifficulties, {});
});

test('meridian unlock checks prerequisites and XP cost accurately', () => {
  assert.equal(canUnlockMeridian('ren_dantian', [], 500).ok, false);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 10).ok, false);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 60).ok, true);
  assert.equal(canUnlockMeridian('ren_dantian', ['ren_huiyin'], 80).ok, true);

  const bonus = aggregateMeridianBonuses(['ren_huiyin', 'du_mingmen']);
  assert.equal(bonus.maxNeiliFlat, 20);
  assert.equal(bonus.damagePct, 0.12);
});

test('validateModJson rejects malformed JSON and clamps safe numeric ranges', () => {
  assert.equal(validateModJson('{broken').ok, false);
  assert.equal(validateModJson('{"physics":{}}').ok, false);

  const okRes = validateModJson(JSON.stringify(CUSTOM_MOD_TEMPLATE));
  assert.equal(okRes.ok, true);
  assert.equal(okRes.mod?.name, CUSTOM_MOD_TEMPLATE.name);

  const extreme = validateModJson(
    JSON.stringify({ name: '测试MOD', combat: { playerDamageMult: 999 } })
  );
  assert.equal(extreme.ok, true);
  assert.equal(extreme.mod?.combat?.playerDamageMult, 4.0);
});

test('compileEffectiveStats merges sect, meridian, and active mod modifiers', () => {
  const save = createDefaultSave();
  const baseStats = compileEffectiveStats(save, BUILT_IN_MODS);
  save.unlockedMeridians = ['du_mingmen'];
  save.activeModIds = ['mod_swift_blade', 'mod_night_rain'];
  const moddedStats = compileEffectiveStats(save, BUILT_IN_MODS);

  assert.ok(moddedStats.damage > baseStats.damage);
  assert.ok(moddedStats.attackSpeed > baseStats.attackSpeed);
  assert.ok(moddedStats.critChance > baseStats.critChance);
  assert.equal(moddedStats.rainMood, true);
});

test('pixel sprite grids have uniform dimensions, valid palette tokens, and distinct models per sect & boss', () => {
  const sectKeys = new Set([
    resolveSectSpriteKey('huashan'),
    resolveSectSpriteKey('wudang'),
    resolveSectSpriteKey('gaibang'),
    resolveSectSpriteKey('emei'),
  ]);
  assert.equal(sectKeys.size, 4);

  const bossKeys = new Set([
    resolveActorSpriteKey({ isPlayer: false, archetype: 'elder_boss', bossStyle: 'heavy_slash' }),
    resolveActorSpriteKey({ isPlayer: false, archetype: 'elder_boss', bossStyle: 'fan_darts' }),
    resolveActorSpriteKey({ isPlayer: false, archetype: 'elder_boss', bossStyle: 'rush_slam' }),
    resolveActorSpriteKey({ isPlayer: false, archetype: 'elder_boss', bossStyle: 'nova_burst' }),
  ]);
  assert.equal(bossKeys.size, 4);

  for (const tpl of Object.values(PIXEL_SPRITES)) {
    for (const frame of tpl.frames) {
      assert.equal(frame.length, tpl.height, `${tpl.key} frame row count mismatch`);
      for (let r = 0; r < frame.length; r++) {
        assert.equal(frame[r].length, tpl.width, `${tpl.key} row ${r} width mismatch`);
        for (const ch of frame[r]) {
          if (ch !== '.') {
            assert.ok(tpl.palette[ch], `${tpl.key} missing palette key '${ch}'`);
          }
        }
      }
    }
  }

  for (const key of Object.keys(PIXEL_SPRITES) as PixelSpriteKey[]) {
    const asset = WUXIA_SPRITE_ASSETS[key];
    assert.ok(asset, `missing generated wuxia sprite asset for ${key}`);
    assert.ok(asset.src.startsWith('/src/assets/images/'));
    assert.ok(asset.worldHeight >= 70 && asset.worldHeight <= 130);
    assert.ok(asset.crop.x >= 0 && asset.crop.y >= 0);
    assert.ok(asset.crop.x + asset.crop.w <= 1.0001);
    assert.ok(asset.crop.y + asset.crop.h <= 1.0001);
  }
});

test('per-map Qiyu usage tracks arenas independently and prevents duplicate marks', () => {
  const def = createDefaultSave();
  assert.deepEqual(def.usedQiyuArenas, []);
  assert.equal(hasUsedArenaQiyu(def.usedQiyuArenas, 'huashan_peak'), false);

  const afterHuashan = markArenaQiyuUsed(def.usedQiyuArenas, 'huashan_peak');
  assert.equal(hasUsedArenaQiyu(afterHuashan, 'huashan_peak'), true);
  assert.equal(hasUsedArenaQiyu(afterHuashan, 'peach_blossom'), false);

  const deduped = markArenaQiyuUsed(afterHuashan, 'huashan_peak');
  assert.deepEqual(deduped, ['huashan_peak']);
});

test('Qiyu outcome resolution can drop equipment or inflict HP loss by probability', () => {
  const riskyChoices = QIYU_EVENTS.flatMap((ev) => ev.choices).filter(
    (c) => (c.equipDropChance ?? 0) > 0 && (c.hpLossChance ?? 0) > 0
  );
  assert.ok(riskyChoices.length >= 4, 'expected multiple Qiyu choices with equipment & HP loss odds');

  const sample = riskyChoices[0];
  // Low RNG (< both chances) should trigger both HP loss and equipment drop
  const hitBoth = resolveQiyuOutcome(sample, {
    arenaChapter: 2,
    difficultyTier: 2,
    rng: () => 0.05,
  });
  assert.equal(hitBoth.triggeredHpLoss, true);
  assert.ok(hitBoth.hpLossAmount > 0);
  assert.ok(hitBoth.hpDelta <= -hitBoth.hpLossAmount + sample.hpDelta);
  assert.equal(hitBoth.droppedEquip, true);
  assert.ok(hitBoth.droppedItem !== null);

  // High RNG (> both chances) should trigger neither random drop nor random HP loss
  const hitNone = resolveQiyuOutcome(sample, {
    arenaChapter: 2,
    difficultyTier: 1,
    rng: () => 0.99,
  });
  assert.equal(hitNone.triggeredHpLoss, false);
  assert.equal(hitNone.hpLossAmount, 0);
  assert.equal(hitNone.droppedEquip, false);
  assert.equal(hitNone.droppedItem, null);
  assert.equal(hitNone.hpDelta, sample.hpDelta);
});

test('death penalty drops 10% silver and conditionally drops unlocked gear', () => {
  const def = createDefaultSave();
  assert.equal(def.silver, 90);

  // High RNG: drops 10% silver (9) but spares equipment
  const noDrop = applyDeathPenalty(def, () => Math.min(0.99, DEATH_EQUIPMENT_DROP_CHANCE + 0.2));
  assert.equal(noDrop.report.silverLost, 9);
  assert.equal(noDrop.nextSilver, 81);
  assert.equal(noDrop.report.droppedItem, null);
  assert.equal(noDrop.nextInventory.length, def.inventory.length);

  // Low RNG: drops 10% silver + removes one unlocked bag item
  const bagDrop = applyDeathPenalty(def, () => 0.02);
  assert.equal(bagDrop.report.silverLost, 9);
  assert.equal(bagDrop.nextSilver, 81);
  assert.equal(bagDrop.report.droppedFrom, 'inventory');
  assert.ok(bagDrop.report.droppedItem !== null);
  assert.equal(bagDrop.nextInventory.length, def.inventory.length - 1);

  // Locked bag items stay protected and fall back to unlocked equipped gear
  const lockedSave = {
    silver: 100,
    inventory: def.inventory.map((it) => ({ ...it, locked: true })),
    equipped: {
      ...def.equipped,
      weapon: { ...def.inventory[0], id: 'eq_worn_sword', locked: false },
    },
  };
  const eqDrop = applyDeathPenalty(lockedSave, () => 0.01);
  assert.equal(eqDrop.report.silverLost, 10);
  assert.equal(eqDrop.nextSilver, 90);
  assert.equal(eqDrop.report.droppedFrom, 'equipped');
  assert.equal(eqDrop.report.droppedItem?.id, 'eq_worn_sword');
  assert.equal(eqDrop.nextEquipped.weapon, null);
  assert.equal(eqDrop.nextInventory.length, def.inventory.length);
});



import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS } from '../data/arenas';
import {
  MERIDIAN_UNLOCK_LEVEL,
  aggregateMeridianBonuses,
  applyMeridianUnlock,
  canUnlockMeridian,
  getEffectiveMeridianCost,
  sumUnlockedMeridianCosts,
} from '../data/meridians';
import { LEVEL_EXP_TABLE, getPlayerLevel } from './levelSystem';
import { BUILT_IN_MODS, CUSTOM_MOD_TEMPLATE, validateModJson } from '../data/mods';
import { SECTS } from '../data/sects';
import {
  ULTIMATE_MANUALS,
  canSynthesizeManual,
  getFragmentKey,
  getManualsForArena,
  rollFinalBossManualFragment,
  synthesizeManual,
} from '../data/manuals';
import {
  DASH_NEILI_COST,
  computeDamage,
  computeMitigatedDamage,
  getDifficultyMultiplier,
  getNextComboStep,
  resolveNextDifficultyTier,
} from './combat';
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

test('every chapter has 10 waves and 3 unique escalating bosses (18 distinct villains total)', () => {
  assert.equal(ARENAS.length, 6);
  const allBossNames = new Set<string>();
  const allBossSprites = new Set<string>();
  const allUltNames = new Set<string>();
  const allUltCallouts = new Set<string>();
  const styles = new Set(ARENAS.map((a) => a.bossProfile.style));
  assert.ok(styles.size >= 4);

  for (const arena of ARENAS) {
    assert.equal(arena.spawnWaves.length, 10, `${arena.name} should have 10 waves`);
    const bosses = arena.bosses as
      | (typeof arena.bossProfile & { wave: number })[]
      | undefined;
    if (!bosses || bosses.length !== 3) {
      throw new Error(`${arena.name} should define exactly 3 bosses`);
    }
    const bossWaves = bosses.map((b) => b.wave);
    assert.deepEqual(bossWaves, [4, 7, 10], `${arena.name} bosses should spawn on waves 4, 7, 10`);

    for (const w of bossWaves) {
      assert.ok(
        arena.spawnWaves[w - 1].some((g) => g.archetype === 'elder_boss'),
        `${arena.name} wave ${w} should include elder_boss`
      );
    }

    for (let i = 0; i < bosses.length; i += 1) {
      const b = bosses[i];
      assert.ok(b.name.length > 0);
      assert.ok(b.ultimateName.length > 0);
      assert.ok(b.ultimateCallout.length > 0);
      allBossNames.add(b.name);
      if (b.spriteKey) allBossSprites.add(b.spriteKey);
      allUltNames.add(b.ultimateName);
      allUltCallouts.add(b.ultimateCallout);
      if (i > 0) {
        assert.ok(b.hpMult > bosses[i - 1].hpMult, `${arena.name} boss ${i + 1} hpMult should exceed previous`);
        assert.ok(b.damageMult > bosses[i - 1].damageMult, `${arena.name} boss ${i + 1} damageMult should exceed previous`);
        assert.ok(b.postureMult > bosses[i - 1].postureMult, `${arena.name} boss ${i + 1} postureMult should exceed previous`);
      }
    }
    assert.equal(arena.bossProfile.name, bosses[2].name, `${arena.name} bossProfile should match final wave 10 boss`);
  }

  assert.equal(allBossNames.size, 18, 'all 18 bosses across 6 maps should have distinct names');
  assert.equal(allBossSprites.size, 18, 'all 18 bosses across 6 maps should have distinct sprites');
  assert.equal(allUltNames.size, 18, 'all 18 bosses should have distinct ultimate names');
  assert.equal(allUltCallouts.size, 18, 'all 18 bosses should have distinct ultimate callouts');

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

test('meridian system unlocks at Lv.15, enforces prerequisites/2x cost, and never reduces player level', () => {
  assert.equal(MERIDIAN_UNLOCK_LEVEL, 15);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 100000, 1).ok, false);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 100000, 14).ok, false);
  assert.match(canUnlockMeridian('ren_huiyin', [], 100000, 14).reason ?? '', /Lv\.15/);

  assert.equal(canUnlockMeridian('ren_dantian', [], 5000, 15).ok, false);
  assert.equal(getEffectiveMeridianCost('ren_huiyin', 0), 400);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 399, 15).ok, false);
  assert.equal(canUnlockMeridian('ren_huiyin', [], 400, 15).ok, true);

  // After 1 node unlocked, cost doubles (700 * 2 = 1400)
  assert.equal(getEffectiveMeridianCost('ren_dantian', 1), 1400);
  assert.equal(canUnlockMeridian('ren_dantian', ['ren_huiyin'], 1399, 15).ok, false);
  assert.equal(canUnlockMeridian('ren_dantian', ['ren_huiyin'], 1400, 15).ok, true);

  // After 2 nodes unlocked, cost quadruples (500 * 4 = 2000)
  assert.equal(getEffectiveMeridianCost('du_mingmen', 2), 2000);
  assert.equal(canUnlockMeridian('du_mingmen', ['ren_huiyin', 'ren_dantian'], 1999, 15).ok, false);
  assert.equal(canUnlockMeridian('du_mingmen', ['ren_huiyin', 'ren_dantian'], 2000, 15).ok, true);

  // Exact Lv.15 threshold: spending XP to open meridians reduces spendable xp, NEVER totalXp or level
  const lv15Threshold = LEVEL_EXP_TABLE[14];
  assert.equal(getPlayerLevel(lv15Threshold), 15);
  const belowCap = applyMeridianUnlock(
    { xp: lv15Threshold, totalXp: lv15Threshold, unlockedMeridians: [] },
    'ren_huiyin',
    14
  );
  assert.equal(belowCap.ok, false);
  assert.equal(belowCap.nextState.xp, lv15Threshold);

  const step1 = applyMeridianUnlock(
    { xp: lv15Threshold, totalXp: lv15Threshold, unlockedMeridians: [] },
    'ren_huiyin',
    getPlayerLevel(lv15Threshold)
  );
  assert.equal(step1.ok, true);
  assert.equal(step1.cost, 400);
  assert.equal(step1.nextState.xp, lv15Threshold - 400);
  assert.equal(step1.nextState.totalXp, lv15Threshold);
  assert.equal(getPlayerLevel(step1.nextState.totalXp), 15);
  assert.equal(getPlayerLevel(step1.nextState.xp), 14, 'Raw remaining xp drops below Lv.15 threshold while totalXp stays Lv.15');

  const step2 = applyMeridianUnlock(
    step1.nextState,
    'ren_dantian',
    getPlayerLevel(step1.nextState.totalXp)
  );
  assert.equal(step2.ok, true);
  assert.equal(step2.cost, 1400);
  assert.equal(step2.nextState.xp, lv15Threshold - 1800);
  assert.equal(step2.nextState.totalXp, lv15Threshold);
  assert.equal(getPlayerLevel(step2.nextState.totalXp), 15);
  assert.equal(sumUnlockedMeridianCosts(['ren_huiyin', 'ren_dantian']), 1800);

  const bonus = aggregateMeridianBonuses(['ren_huiyin', 'du_mingmen']);
  assert.equal(bonus.maxNeiliFlat, 6);
  assert.equal(bonus.damagePct, 0.03);

  const allBonus = aggregateMeridianBonuses([
    'ren_huiyin', 'ren_dantian', 'ren_shanzhong', 'ren_baihui',
    'du_mingmen', 'du_dazhui', 'du_fengfu',
    'chong_quchi', 'chong_hegu', 'chong_laogong',
    'dai_zusanli', 'dai_yongquan',
  ]);
  assert.ok(allBonus.maxHpFlat <= 20);
  assert.ok(allBonus.damagePct <= 0.12);
  assert.ok(allBonus.neiliRegenFlat <= 1.0);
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

  const bossKeys = new Set(
    ARENAS.map((arena) =>
      resolveActorSpriteKey({
        isPlayer: false,
        archetype: 'elder_boss',
        bossStyle: arena.bossProfile.style,
        bossSpriteKey: arena.bossProfile.spriteKey,
      })
    )
  );
  assert.equal(bossKeys.size, 6, 'all 6 chapter bosses should use distinct sprite keys');

  const regularEnemyKeys = new Set<string>();
  for (const arena of ARENAS) {
    const themes = arena.enemyThemes as
      | Record<'bandit' | 'assassin' | 'charger', { spriteKey: string }>
      | undefined;
    if (!themes) {
      throw new Error(`${arena.name} should define enemyThemes`);
    }
    for (const arch of ['bandit', 'assassin', 'charger'] as const) {
      const spriteKey: string = themes[arch].spriteKey;
      const resolved = resolveActorSpriteKey({
        isPlayer: false,
        archetype: arch,
        enemySpriteKey: spriteKey,
      });
      assert.equal(resolved, spriteKey);
      regularEnemyKeys.add(resolved);
    }
  }
  assert.equal(regularEnemyKeys.size, 18, 'all 6 maps should have 3 distinct enemy models each (18 total)');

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

test('neili regen is greatly slowed, ultimate skill costs are doubled, and dash consumes neili', () => {
  const stats = compileEffectiveStats(createDefaultSave(), BUILT_IN_MODS);
  assert.equal(stats.neiliRegen, 0.9);
  assert.equal(SECTS.huashan.neiliCost, 60);
  assert.equal(SECTS.wudang.neiliCost, 52);
  assert.equal(SECTS.gaibang.neiliCost, 70);
  assert.equal(SECTS.emei.neiliCost, 56);
  assert.equal(DASH_NEILI_COST, 15);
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

import {
  buildEndlessWaveGroups,
  getEndlessBossIndex,
  getEndlessWaveMultiplier,
} from './combat';
import {
  prepareLeaderboardPayload,
  sanitizePlayerName,
  sortLeaderboardEntries,
} from './leaderboardRules';
import { computeCombatPower, getCombatPowerTier } from './combatPower';

test('endless mode scales waves monotonically and rotates bosses every 3 waves', () => {
  const def = createDefaultSave();
  assert.equal(def.gameMode, 'story');
  assert.equal(def.bestEndlessWave, 0);
  assert.equal(def.playerName, '江湖少侠');

  const w1 = getEndlessWaveMultiplier(1, 1);
  const w4 = getEndlessWaveMultiplier(4, 1);
  const w8 = getEndlessWaveMultiplier(8, 2);
  assert.ok(w1.hp < w4.hp && w4.hp < w8.hp);
  assert.ok(w1.damage < w4.damage && w4.damage < w8.damage);

  const g1 = buildEndlessWaveGroups(1);
  const g3 = buildEndlessWaveGroups(3);
  const g6 = buildEndlessWaveGroups(6);
  assert.equal(g1.some((g) => g.archetype === 'elder_boss'), false);
  assert.equal(g3.some((g) => g.archetype === 'elder_boss'), true);
  assert.equal(g6.some((g) => g.archetype === 'elder_boss'), true);

  assert.equal(getEndlessBossIndex(3), 0);
  assert.equal(getEndlessBossIndex(6), 1);
  assert.equal(getEndlessBossIndex(9), 2);
  assert.equal(getEndlessBossIndex(12), 3);
  assert.equal(getEndlessBossIndex(15), 4);
  assert.equal(getEndlessBossIndex(18), 5);
  assert.equal(getEndlessBossIndex(21), 0);
});

test('leaderboard payload validation clamps lengths/bounds and sorts across wave, score, level, and combatPower', () => {
  assert.equal(sanitizePlayerName('   '), '江湖少侠');
  assert.equal(sanitizePlayerName('沈青河\n破虚九式'), '沈青河 破虚九式');
  assert.equal(Array.from(sanitizePlayerName('一二三四五六七八九十一二三四五六七八九十超长')).length, 20);

  const payload = prepareLeaderboardPayload('user_123-abc', {
    playerName: '',
    sectId: 'wudang',
    bestScore: 1234.8,
    bestEndlessWave: 99999,
    bestCombo: -5,
    difficultyTier: 3,
    level: 99,
    combatPower: -42,
  });
  assert.equal(payload.playerName, '江湖少侠');
  assert.equal(payload.sectId, 'wudang');
  assert.equal(payload.bestScore, 1234);
  assert.equal(payload.bestEndlessWave, 9999);
  assert.equal(payload.bestCombo, 0);
  assert.equal(payload.difficultyTier, 3);
  assert.equal(payload.level, 60);
  assert.equal(payload.combatPower, 0);

  const sampleEntries = [
    {
      uid: 'a',
      playerName: '甲',
      sectId: 'huashan' as const,
      bestScore: 9000,
      bestEndlessWave: 3,
      bestCombo: 20,
      difficultyTier: 1 as const,
      level: 12,
      combatPower: 4200,
      updatedAtMs: 1,
    },
    {
      uid: 'b',
      playerName: '乙',
      sectId: 'emei' as const,
      bestScore: 4500,
      bestEndlessWave: 7,
      bestCombo: 32,
      difficultyTier: 2 as const,
      level: 28,
      combatPower: 3100,
      updatedAtMs: 2,
    },
    {
      uid: 'c',
      playerName: '丙',
      sectId: 'gaibang' as const,
      bestScore: 2200,
      bestEndlessWave: 2,
      bestCombo: 15,
      difficultyTier: 1 as const,
      level: 28,
      combatPower: 5600,
      updatedAtMs: 3,
    },
  ];

  const sortedByWave = sortLeaderboardEntries(sampleEntries, 'bestEndlessWave');
  assert.equal(sortedByWave[0].uid, 'b');

  const sortedByScore = sortLeaderboardEntries(sampleEntries, 'bestScore');
  assert.equal(sortedByScore[0].uid, 'a');

  const sortedByLevel = sortLeaderboardEntries(sampleEntries, 'level');
  assert.equal(sortedByLevel[0].uid, 'c', 'Tied Lv.28 ranks higher combatPower first');
  assert.equal(sortedByLevel[1].uid, 'b');
  assert.equal(sortedByLevel[2].uid, 'a');

  const sortedByPower = sortLeaderboardEntries(sampleEntries, 'combatPower');
  assert.equal(sortedByPower[0].uid, 'c');
  assert.equal(sortedByPower[1].uid, 'a');
  assert.equal(sortedByPower[2].uid, 'b');
});

test('combat power evaluation grows with progression, ignores sandbox MODs, and assigns tier labels', () => {
  const baseSave = createDefaultSave();
  const baseEval = computeCombatPower(baseSave);
  assert.ok(baseEval.total > 400);
  assert.equal(baseEval.tierLabel, getCombatPowerTier(baseEval.total).label);

  // Active sandbox MODs must NOT inflate official Combat Power
  const moddedSave = { ...baseSave, activeModIds: ['mod_swift_blade', 'mod_iron_stance'] };
  assert.equal(computeCombatPower(moddedSave).total, baseEval.total);

  // Leveling up, equipping gear, unlocking meridians, and learning manuals increase Combat Power
  const gearedSave = {
    ...baseSave,
    xp: 22650,
    totalXp: 22650,
    unlockedMeridians: ['ren_huiyin', 'du_mingmen'],
    ownedManualIds: ['zixia_shengong'],
    equippedManualId: 'zixia_shengong',
    equipped: {
      ...baseSave.equipped,
      weapon: {
        id: 'test_epic_blade',
        name: '青冥紫锋剑',
        slot: 'weapon' as const,
        rarity: 'epic' as const,
        level: 15,
        enhanceLevel: 3,
        desc: '测试神兵',
        sellSilver: 90,
        sellXp: 40,
        bonuses: { damagePct: 0.24, critChanceFlat: 0.06 },
      },
    },
  };
  const gearedEval = computeCombatPower(gearedSave);
  assert.ok(gearedEval.total > baseEval.total + 1500);
  assert.ok(gearedEval.gear > baseEval.gear);
  assert.ok(gearedEval.mastery > baseEval.mastery);
  assert.ok(gearedEval.offense > baseEval.offense);
});

test('sects match requested archetypes: balanced Huashan, ranged fragile high-neili Wudang, high-HP high-def Gaibang', () => {
  const huashan = SECTS.huashan;
  const wudang = SECTS.wudang;
  const gaibang = SECTS.gaibang;

  assert.equal(huashan.baseHp, 115);
  assert.equal(huashan.baseNeili, 100);
  assert.equal(huashan.attackStyle, 'melee');

  assert.equal(wudang.attackStyle, 'ranged');
  assert.ok(wudang.baseHp < huashan.baseHp, 'Wudang initial HP should be lower than Huashan');
  assert.ok(wudang.baseNeili > huashan.baseNeili, 'Wudang initial Neili should be higher than Huashan');

  assert.equal(gaibang.attackStyle, 'melee');
  assert.ok(gaibang.baseHp > huashan.baseHp, 'Gaibang initial HP should be higher than Huashan');
  assert.ok(gaibang.baseDefense > huashan.baseDefense, 'Gaibang initial defense should be higher than Huashan');

  const rawHit = 100;
  const huashanTaken = computeMitigatedDamage(rawHit, huashan.baseDefense);
  const gaibangTaken = computeMitigatedDamage(rawHit, gaibang.baseDefense);
  assert.ok(gaibangTaken < huashanTaken, 'Gaibang should mitigate significantly more damage');
});

import { EquipmentItem } from '../types';
import {
  createEmptyEndlessEquipment,
  createEmptyEndlessResources,
  resolveActiveEquipment,
  resolveActiveResources,
  equipItemInState,
  unequipSlotInState,
  addDropToInventory,
} from './endlessEquipment';

test('endless mode strictly isolates equipment: cannot bring in story gear, cannot bring out endless gear', () => {
  const storySave = createDefaultSave();
  // Equip a powerful weapon in story mode
  storySave.equipped.weapon = {
    id: 'legendary_story_sword',
    name: '重岳乌钢剑',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '重剑无锋，大巧不工。',
    sellSilver: 150,
    sellXp: 90,
    bonuses: { damagePct: 0.15 },
  };
  const storyInventoryCount = storySave.inventory.length;

  // 1. In title screen or story mode, resolveActiveEquipment resolves story gear
  const titleEquip = resolveActiveEquipment(storySave, false, createEmptyEndlessEquipment());
  assert.equal(titleEquip.equipped.weapon?.name, '重岳乌钢剑');
  assert.equal(titleEquip.inventory.length, storyInventoryCount);

  // 2. Entering Endless Mode: story equipment CANNOT be brought in
  storySave.gameMode = 'endless';
  const endlessState = createEmptyEndlessEquipment();
  const activeInEndless = resolveActiveEquipment(storySave, true, endlessState);
  assert.equal(activeInEndless.equipped.weapon, null, 'Story weapon must NOT be brought into endless mode');
  assert.equal(activeInEndless.inventory.length, 0, 'Story bag must NOT be brought into endless mode');

  // 3. Picking up loot in endless mode adds ONLY to endless inventory
  const endlessSword: EquipmentItem = {
    id: 'endless_drop_sword_1',
    name: '青锋短剑',
    slot: 'weapon',
    rarity: 'rare',
    desc: '试炼拾获之利刃。',
    sellSilver: 30,
    sellXp: 20,
    bonuses: { damagePct: 0.05 },
  };
  endlessState.inventory = addDropToInventory(endlessState.inventory, endlessSword);
  assert.equal(endlessState.inventory.length, 1);
  assert.equal(storySave.inventory.length, storyInventoryCount, 'Story inventory must remain untouched');

  // 4. Equipping in endless mode affects only endless slots
  const equipRes = equipItemInState(endlessState, 'endless_drop_sword_1');
  endlessState.equipped = equipRes.equipped;
  endlessState.inventory = equipRes.inventory;
  assert.equal(endlessState.equipped.weapon?.name, '青锋短剑');
  assert.equal(storySave.equipped.weapon?.name, '重岳乌钢剑', 'Story equipped weapon must remain 重岳乌钢剑');

  // 5. Unequipping in endless mode
  const unequipRes = unequipSlotInState(endlessState, 'weapon');
  endlessState.equipped = unequipRes.equipped;
  endlessState.inventory = unequipRes.inventory;
  assert.equal(endlessState.equipped.weapon, null);
  assert.equal(endlessState.inventory.length, 1);

  // 6. Exiting / dying in Endless Mode: endless gear CANNOT be brought out
  // When run ends, endless state is reset and returning to story mode restores story gear intact
  const finalStoryEquip = resolveActiveEquipment(storySave, false, createEmptyEndlessEquipment());
  assert.equal(finalStoryEquip.equipped.weapon?.name, '重岳乌钢剑', 'Story weapon intact');
  assert.equal(finalStoryEquip.inventory.length, storyInventoryCount, 'Endless drops did not leak into story inventory');
});

test('sect skills are ordinary techniques and supreme manuals require fragments 1-5 to synthesize', () => {
  assert.equal(SECTS.huashan.skillName, '苍岳剑法');
  assert.equal(SECTS.wudang.skillName, '栖云剑法');
  assert.equal(SECTS.gaibang.skillName, '四海掌法');
  assert.equal(SECTS.emei.skillName, '绯莲剑法');

  const def = createDefaultSave();
  assert.deepEqual(def.manualFragments, {});
  assert.deepEqual(def.ownedManualIds, []);
  assert.equal(def.equippedManualId, null);

  assert.equal(ULTIMATE_MANUALS.length, 12);
  const allIds = new Set(ULTIMATE_MANUALS.map((m) => m.id));
  assert.equal(allIds.size, 12);

  for (const arena of ARENAS) {
    const manuals = getManualsForArena(arena.id);
    assert.equal(manuals.length, 2, `${arena.name} should have exactly 2 supreme manuals`);
    for (let i = 0; i < 20; i += 1) {
      const drop = rollFinalBossManualFragment(arena.id, () => (i * 0.17) % 1);
      assert.ok(manuals.some((m) => m.id === drop.manualId));
      assert.ok(drop.fragmentIndex >= 1 && drop.fragmentIndex <= 5);
    }
  }

  const partial = {
    [getFragmentKey('zixia_shengong', 1)]: 1,
    [getFragmentKey('zixia_shengong', 2)]: 1,
    [getFragmentKey('zixia_shengong', 3)]: 1,
    [getFragmentKey('zixia_shengong', 4)]: 1,
  };
  assert.equal(canSynthesizeManual(partial, [], 'zixia_shengong').ok, false);
  const failRes = synthesizeManual(partial, [], 'zixia_shengong');
  assert.equal(failRes.ok, false);

  const full = {
    ...partial,
    [getFragmentKey('zixia_shengong', 1)]: 2,
    [getFragmentKey('zixia_shengong', 5)]: 1,
  };
  const okRes = synthesizeManual(full, [], 'zixia_shengong');
  assert.equal(okRes.ok, true);
  assert.deepEqual(okRes.ownedIds, ['zixia_shengong']);
  assert.equal(okRes.fragments[getFragmentKey('zixia_shengong', 1)], 1);
  assert.equal(okRes.fragments[getFragmentKey('zixia_shengong', 5)], undefined);
  assert.equal(canSynthesizeManual(okRes.fragments, okRes.ownedIds, 'zixia_shengong').ok, false);
});

test('endless mode strictly isolates silver, materials, XP/level, and meridians from story save', () => {
  const storySave = createDefaultSave();
  storySave.silver = 500;
  storySave.xp = 3800; // Lv.6 in story mode
  storySave.totalXp = 3800;
  storySave.unlockedMeridians = ['ren_zhongfu', 'ren_danzhong'];
  storySave.materials = {
    iron_sand: 12,
    cold_steel: 6,
    xuantie: 3,
    shenbing_sui: 1,
  };

  // In story mode / title screen, active resources reflect story save
  const storyActive = resolveActiveResources(storySave, false, createEmptyEndlessResources());
  assert.equal(storyActive.silver, 500);
  assert.equal(storyActive.materials.iron_sand, 12);
  assert.equal(storyActive.xp, 3800);
  assert.equal(storyActive.totalXp, 3800);
  assert.deepEqual(storyActive.unlockedMeridians, ['ren_zhongfu', 'ren_danzhong']);

  // Entering Endless Mode starts from 0 XP (Lv.1), empty meridians, 0 silver, and 0 materials
  storySave.gameMode = 'endless';
  const endlessRun = createEmptyEndlessResources();
  const endlessActive = resolveActiveResources(storySave, true, endlessRun);
  assert.equal(endlessActive.silver, 0, 'Story silver must NOT enter endless mode');
  assert.equal(endlessActive.materials.iron_sand, 0, 'Story materials must NOT enter endless mode');
  assert.equal(endlessActive.materials.cold_steel, 0);
  assert.equal(endlessActive.materials.xuantie, 0);
  assert.equal(endlessActive.materials.shenbing_sui, 0);
  assert.equal(endlessActive.xp, 0, 'Endless mode must start from 0 XP');
  assert.equal(endlessActive.totalXp, 0, 'Endless mode must start from 0 totalXp');
  assert.equal(getPlayerLevel(endlessActive.totalXp), 1, 'Endless mode must start at base level Lv.1');
  assert.deepEqual(endlessActive.unlockedMeridians, [], 'Story meridians must NOT enter endless mode');

  // Leveling up, unlocking meridians, or acquiring resources inside endless mode stays scoped to endlessRun
  endlessRun.silver += 45;
  endlessRun.materials.iron_sand += 2;
  endlessRun.xp += 1200; // Levels up inside endless mode
  endlessRun.totalXp += 1200;
  endlessRun.unlockedMeridians = ['ren_zhongfu'];
  assert.equal(resolveActiveResources(storySave, true, endlessRun).silver, 45);
  assert.equal(resolveActiveResources(storySave, true, endlessRun).materials.iron_sand, 2);
  assert.equal(resolveActiveResources(storySave, true, endlessRun).xp, 1200);
  assert.equal(resolveActiveResources(storySave, true, endlessRun).totalXp, 1200);
  assert.ok(getPlayerLevel(resolveActiveResources(storySave, true, endlessRun).totalXp) > 1);
  assert.equal(storySave.xp, 3800, 'Endless XP gain must NOT leak into story save');
  assert.equal(storySave.totalXp, 3800);
  assert.deepEqual(storySave.unlockedMeridians, ['ren_zhongfu', 'ren_danzhong']);

  // Exiting endless mode resets temporary resources and leaves story save completely untouched
  const afterExit = resolveActiveResources(storySave, false, createEmptyEndlessResources());
  assert.equal(afterExit.silver, 500);
  assert.equal(afterExit.materials.iron_sand, 12);
  assert.equal(afterExit.materials.shenbing_sui, 1);
  assert.equal(afterExit.xp, 3800, 'Story XP must remain intact after exiting endless mode');
  assert.equal(afterExit.totalXp, 3800);
  assert.deepEqual(afterExit.unlockedMeridians, ['ren_zhongfu', 'ren_danzhong']);
});

import {
  LANDSCAPE_ACTION_BUTTONS,
  computeMinActionGap,
  computeResponsiveCameraZoom,
  isLandscapePhoneViewport,
  shouldAutoEnableTouchControls,
} from './viewport';
import { computeReconnectDelayMs } from './network';

test('resolveNextDifficultyTier advances 1->2->3 when unlocked and stops at difficulty 3', () => {
  assert.equal(resolveNextDifficultyTier(1, 1), null, 'Cannot advance if tier 2 is still locked');
  assert.equal(resolveNextDifficultyTier(1, 2), 2, 'Advances 1 -> 2 once unlocked');
  assert.equal(resolveNextDifficultyTier(1, 3), 2, 'Advances step-by-step from 1 -> 2');
  assert.equal(resolveNextDifficultyTier(2, 2), null, 'Cannot advance if tier 3 is still locked');
  assert.equal(resolveNextDifficultyTier(2, 3), 3, 'Advances 2 -> 3 once unlocked');
  assert.equal(resolveNextDifficultyTier(3, 3), null, 'Difficulty 3 is max tier');
});

test('viewport helpers detect landscape phones, auto-enable touch controls, and scale camera zoom', () => {
  // Desktop 1440x900
  assert.equal(isLandscapePhoneViewport(1440, 900), false);
  assert.equal(
    shouldAutoEnableTouchControls({ width: 1440, height: 900, coarsePointer: false, maxTouchPoints: 0 }),
    false
  );
  // Touch laptop 1440x900 (fine pointer + touch screen)
  assert.equal(
    shouldAutoEnableTouchControls({ width: 1440, height: 900, coarsePointer: false, maxTouchPoints: 10 }),
    false
  );
  assert.equal(computeResponsiveCameraZoom(1440, 900), 1);

  // Portrait phone 390x844
  assert.equal(isLandscapePhoneViewport(390, 844), false);
  assert.equal(
    shouldAutoEnableTouchControls({ width: 390, height: 844, coarsePointer: true, maxTouchPoints: 5 }),
    true
  );
  assert.ok(computeResponsiveCameraZoom(390, 844) < 0.82);

  // Landscape phones: 844x390, 667x375, 932x430 (even when desktop-emulated with coarsePointer=false)
  assert.equal(isLandscapePhoneViewport(844, 390), true);
  assert.equal(isLandscapePhoneViewport(667, 375), true);
  assert.equal(isLandscapePhoneViewport(932, 430), true);
  assert.equal(
    shouldAutoEnableTouchControls({ width: 844, height: 390, coarsePointer: false, maxTouchPoints: 0 }),
    true
  );
  assert.equal(
    shouldAutoEnableTouchControls({ width: 932, height: 430, coarsePointer: true, maxTouchPoints: 5 }),
    true
  );
  const zoom844 = computeResponsiveCameraZoom(844, 390);
  const zoom667 = computeResponsiveCameraZoom(667, 375);
  assert.ok(zoom844 >= 0.68 && zoom844 <= 0.8);
  assert.ok(zoom667 >= 0.68 && zoom667 <= 0.8);

  // Tablet 1024x768 (landscape but height > 540, not a landscape phone)
  assert.equal(isLandscapePhoneViewport(1024, 768), false);
  assert.equal(computeResponsiveCameraZoom(1024, 768), 1);
});

test('landscape phone radial action buttons keep >= 44px targets, fit in 174x158, and maintain >= 10px gap', () => {
  assert.equal(LANDSCAPE_ACTION_BUTTONS.length, 7);
  for (const btn of LANDSCAPE_ACTION_BUTTONS) {
    assert.ok(btn.size >= 44, `${btn.id} touch target should be >= 44px (got ${btn.size})`);
    assert.ok(btn.right >= 0 && btn.bottom >= 0, `${btn.id} offsets must be non-negative`);
    assert.ok(btn.right + btn.size <= 174, `${btn.id} exceeds 174px cluster width`);
    assert.ok(btn.bottom + btn.size <= 158, `${btn.id} exceeds 158px cluster height`);
  }
  const { minGap, pair } = computeMinActionGap(LANDSCAPE_ACTION_BUTTONS);
  assert.ok(minGap >= 10, `minimum gap between buttons should be >= 10px (got ${minGap}px for ${pair?.join(' <-> ')})`);
});

test('computeReconnectDelayMs scales exponentially and caps at 20s', () => {
  assert.equal(computeReconnectDelayMs(0), 1500);
  assert.equal(computeReconnectDelayMs(1), 3000);
  assert.equal(computeReconnectDelayMs(2), 6000);
  assert.equal(computeReconnectDelayMs(3), 12_000);
  assert.equal(computeReconnectDelayMs(4), 20_000);
  assert.equal(computeReconnectDelayMs(99), 20_000);
  assert.equal(computeReconnectDelayMs(-5), 1500);
});


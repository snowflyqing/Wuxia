import test from 'node:test';
import assert from 'node:assert/strict';
import { JIANGHU_BOUNTIES, STORY_QUESTS } from '../data/quests';
import { createDefaultSave } from './gameLoop';
import {
  ALL_QUESTS,
  claimQuestInSave,
  countClaimableQuests,
  formatRewardMaterials,
  getActiveMainQuest,
  incrementQuestProgressList,
  normalizeQuestProgress,
  syncRetroactiveQuestProgress,
} from './questSystem';

test('ALL_QUESTS merges 14 story quests and 5 bounties with unique IDs and valid combo target', () => {
  assert.equal(STORY_QUESTS.length, 14);
  assert.equal(JIANGHU_BOUNTIES.length, 5);
  const ids = ALL_QUESTS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  const comboQuest = STORY_QUESTS.find((q) => q.id === 'q_combo_flow');
  assert.ok(comboQuest);
  assert.equal(comboQuest.target, 10);
});

test('countClaimableQuests ignores in-progress quests and counts only completed unclaimed quests', () => {
  let list = normalizeQuestProgress([]);
  // 2 kills out of 4 should NOT be counted as claimable
  list = incrementQuestProgressList(list, 'kills', 2);
  assert.equal(countClaimableQuests(list, 'all'), 0);

  // Reach 5 kills: completes q_first_blood (4), NOT bounty_kills (20)
  list = incrementQuestProgressList(list, 'kills', 3);
  assert.equal(countClaimableQuests(list, 'story'), 1);
  assert.equal(countClaimableQuests(list, 'bounty'), 0);
  assert.equal(countClaimableQuests(list, 'all'), 1);

  // Reach 5 parries: completes q_parry_master (3) AND bounty_parry (5)
  list = incrementQuestProgressList(list, 'parries', 5);
  assert.equal(countClaimableQuests(list, 'story'), 2);
  assert.equal(countClaimableQuests(list, 'bounty'), 1);
  assert.equal(countClaimableQuests(list, 'all'), 3);
});

test('getActiveMainQuest prioritizes claimable story quest, then next incomplete chapter', () => {
  let list = normalizeQuestProgress([]);
  assert.equal(getActiveMainQuest(list)?.def.id, 'q_first_blood');

  // Complete a later quest while earlier is incomplete -> nudges player to claim it
  list = incrementQuestProgressList(list, 'qiyu', 1);
  const claimable = getActiveMainQuest(list);
  assert.ok(claimable);
  assert.equal(claimable.def.id, 'q_qiyu_destiny');
  assert.equal(claimable.claimable, true);
  assert.equal(claimable.pct, 100);
});

test('claimQuestInSave grants xp, silver, sectRep, materials and blocks double claim', () => {
  const save = createDefaultSave();
  save.questProgress = incrementQuestProgressList(save.questProgress, 'kills', 4);
  const prevXp = save.xp;
  const prevSilver = save.silver;
  const prevIron = save.materials.iron_sand ?? 0;

  const first = claimQuestInSave(save, 'q_first_blood');
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.nextSave.xp, prevXp + first.def.rewardXp);
  assert.equal(first.nextSave.silver, prevSilver + first.def.rewardSilver);
  assert.equal(first.nextSave.materials.iron_sand, prevIron + 2);
  assert.match(formatRewardMaterials(first.def.rewardMaterials), /百炼精铁×2/);

  // Double-claim must fail
  const second = claimQuestInSave(first.nextSave, 'q_first_blood');
  assert.equal(second.ok, false);
});

test('syncRetroactiveQuestProgress unlocks chapter, meridian, manual, difficulty and stat milestones', () => {
  const save = createDefaultSave();
  save.clearedArenas = ['huashan_peak', 'peach_blossom'];
  save.clearedArenaDifficulties = { peach_blossom: [1, 2] };
  save.unlockedMeridians = ['ren_1'];
  save.ownedManualIds = ['jiuyin_sword'];
  save.totalKills = 20;
  save.totalParries = 5;
  save.bestCombo = 12;
  save.qiyuCount = 3;

  const synced = syncRetroactiveQuestProgress(save);
  const byId = new Map(synced.map((p) => [p.questId, p.progress]));
  assert.equal(byId.get('q_clear_ch2'), 1);
  assert.equal(byId.get('q_meridian_awake'), 1);
  assert.equal(byId.get('q_manual_craft'), 1);
  assert.equal(byId.get('q_diff2_clear'), 1);
  assert.equal(byId.get('bounty_kills'), 20);
  assert.equal(byId.get('bounty_parry'), 5);
  assert.equal(byId.get('bounty_combo'), 12);
  assert.equal(byId.get('bounty_qiyu_3'), 3);
});

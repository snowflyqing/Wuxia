import test from 'node:test';
import assert from 'node:assert/strict';
import { computeHudEmitSignature, resolveAdaptiveCanvasDpr } from './hudThrottle';

test('resolveAdaptiveCanvasDpr caps large Retina viewports cleanly without shrinking small screens', () => {
  assert.equal(resolveAdaptiveCanvasDpr(1, 1440, 900), 1);
  assert.equal(resolveAdaptiveCanvasDpr(2, 1440, 900), 1.5);
  assert.equal(resolveAdaptiveCanvasDpr(3, 844, 390), 1.75);
  assert.equal(resolveAdaptiveCanvasDpr(0.5, 1280, 720), 1);
});

test('computeHudEmitSignature ignores sub-display cooldown/neili jitter and detects real changes', () => {
  const base = {
    gameState: 'playing',
    gameMode: 'story',
    sectId: 'huashan',
    arenaId: 'huashan_peak',
    wave: 1,
    enemiesRemaining: 3,
    hp: 115,
    ghostHp: 115,
    neili: 99.6,
    maxHp: 115,
    maxNeili: 100,
    totalXp: 60,
    silver: 90,
    combo: 0,
    score: 0,
    skillCooldown: 0.41,
    secondarySkillCooldown: 0,
    heavySkillCooldown: 0,
    ultimateCooldown: 0,
    dashCooldown: 0,
    parryActive: false,
    nearQiyu: false,
    qiyuTriggered: false,
    activeNotice: '',
    bagCount: 2,
    multiplayerCount: 0,
    muted: false,
    bgmMuted: false,
  };

  const sigA = computeHudEmitSignature(base);
  const sigB = computeHudEmitSignature({ ...base, neili: 100.1, skillCooldown: 0.49 });
  assert.equal(sigA, sigB);

  const sigC = computeHudEmitSignature({ ...base, hp: 110 });
  assert.notEqual(sigA, sigC);

  const sigD = computeHudEmitSignature({ ...base, skillCooldown: 0 });
  assert.notEqual(sigA, sigD);
});

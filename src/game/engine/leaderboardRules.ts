import { DifficultyTier, SectId } from '../types';

export type LeaderboardSortKey = 'bestEndlessWave' | 'bestScore' | 'level' | 'combatPower';

export interface LeaderboardEntry {
  uid: string;
  playerName: string;
  sectId: SectId;
  bestScore: number;
  bestEndlessWave: number;
  bestCombo: number;
  difficultyTier: DifficultyTier;
  level: number;
  combatPower: number;
  updatedAtMs: number;
}

export interface LeaderboardSubmissionInput {
  playerName: string;
  sectId: SectId;
  bestScore: number;
  bestEndlessWave: number;
  bestCombo: number;
  difficultyTier: DifficultyTier;
  level: number;
  combatPower: number;
}

export interface PreparedLeaderboardPayload {
  uid: string;
  playerName: string;
  sectId: SectId;
  bestScore: number;
  bestEndlessWave: number;
  bestCombo: number;
  difficultyTier: DifficultyTier;
  level: number;
  combatPower: number;
}

const VALID_SECTS: readonly SectId[] = ['huashan', 'wudang', 'gaibang', 'emei'];
const UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizePlayerName(raw: string): string {
  const collapsed = String(raw ?? '')
    .replace(/[\r\n\t\u0000-\u001f]+/g, ' ')
    .trim();
  if (!collapsed) return '江湖少侠';
  return Array.from(collapsed).slice(0, 20).join('');
}

export function prepareLeaderboardPayload(
  uid: string,
  input: LeaderboardSubmissionInput
): PreparedLeaderboardPayload {
  const cleanUid = String(uid ?? '').trim();
  if (!UID_PATTERN.test(cleanUid)) {
    throw new Error('无效的玩家身份标识');
  }

  const sectId: SectId = VALID_SECTS.includes(input.sectId) ? input.sectId : 'huashan';
  const bestScore = Math.max(0, Math.min(99_999_999, Math.floor(Number(input.bestScore) || 0)));
  const bestEndlessWave = Math.max(
    0,
    Math.min(9999, Math.floor(Number(input.bestEndlessWave) || 0))
  );
  const bestCombo = Math.max(0, Math.min(9999, Math.floor(Number(input.bestCombo) || 0)));
  const rawTier = Math.floor(Number(input.difficultyTier) || 1);
  const difficultyTier: DifficultyTier =
    rawTier >= 3 ? 3 : rawTier === 2 ? 2 : 1;
  const level = Math.max(1, Math.min(60, Math.floor(Number(input.level) || 1)));
  const combatPower = Math.max(
    0,
    Math.min(9_999_999, Math.floor(Number(input.combatPower) || 0))
  );

  return {
    uid: cleanUid,
    playerName: sanitizePlayerName(input.playerName),
    sectId,
    bestScore,
    bestEndlessWave,
    bestCombo,
    difficultyTier,
    level,
    combatPower,
  };
}

export function sortLeaderboardEntries(
  entries: LeaderboardEntry[],
  sortBy: LeaderboardSortKey,
  maxEntries = 20
): LeaderboardEntry[] {
  const limitCount = Math.max(1, Math.min(50, Math.floor(maxEntries)));
  const copy = [...entries];
  copy.sort((a, b) => {
    if (sortBy === 'level') {
      if (b.level !== a.level) return b.level - a.level;
      if (b.combatPower !== a.combatPower) return b.combatPower - a.combatPower;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      return b.bestEndlessWave - a.bestEndlessWave;
    }
    if (sortBy === 'combatPower') {
      if (b.combatPower !== a.combatPower) return b.combatPower - a.combatPower;
      if (b.level !== a.level) return b.level - a.level;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      return b.bestEndlessWave - a.bestEndlessWave;
    }
    if (sortBy === 'bestEndlessWave') {
      if (b.bestEndlessWave !== a.bestEndlessWave) {
        return b.bestEndlessWave - a.bestEndlessWave;
      }
      if (b.bestScore !== a.bestScore) {
        return b.bestScore - a.bestScore;
      }
      if (b.combatPower !== a.combatPower) {
        return b.combatPower - a.combatPower;
      }
      return b.bestCombo - a.bestCombo;
    }
    if (b.bestScore !== a.bestScore) {
      return b.bestScore - a.bestScore;
    }
    if (b.bestEndlessWave !== a.bestEndlessWave) {
      return b.bestEndlessWave - a.bestEndlessWave;
    }
    if (b.combatPower !== a.combatPower) {
      return b.combatPower - a.combatPower;
    }
    return b.bestCombo - a.bestCombo;
  });
  return copy.slice(0, limitCount);
}

import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  LeaderboardEntry,
  LeaderboardSortKey,
  LeaderboardSubmissionInput,
  prepareLeaderboardPayload,
  sortLeaderboardEntries,
} from '../game/engine/leaderboardRules';
import { DifficultyTier, SectId } from '../game/types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const LEADERBOARD_COLLECTION = 'leaderboard';
const pendingByUid = new Map<string, Promise<void>>();

function parseEntryDoc(raw: Record<string, unknown>, fallbackId: string): LeaderboardEntry {
  const sectRaw = raw.sectId;
  const sectId: SectId =
    sectRaw === 'huashan' || sectRaw === 'wudang' || sectRaw === 'gaibang' || sectRaw === 'emei'
      ? sectRaw
      : 'huashan';
  const tierRaw = Number(raw.difficultyTier ?? 1);
  const difficultyTier: DifficultyTier = tierRaw >= 3 ? 3 : tierRaw === 2 ? 2 : 1;
  const updated = raw.updatedAt;
  const updatedAtMs =
    updated instanceof Timestamp
      ? updated.toMillis()
      : typeof updated === 'number'
        ? updated
        : 0;

  return {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : fallbackId,
    playerName: typeof raw.playerName === 'string' && raw.playerName ? raw.playerName : '江湖少侠',
    sectId,
    bestScore: Math.max(0, Math.floor(Number(raw.bestScore ?? 0))),
    bestEndlessWave: Math.max(0, Math.floor(Number(raw.bestEndlessWave ?? 0))),
    bestCombo: Math.max(0, Math.floor(Number(raw.bestCombo ?? 0))),
    difficultyTier,
    level: Math.max(1, Math.min(60, Math.floor(Number(raw.level ?? 1) || 1))),
    combatPower: Math.max(0, Math.min(9_999_999, Math.floor(Number(raw.combatPower ?? 0) || 0))),
    updatedAtMs,
  };
}

export async function fetchLeaderboard(
  sortBy: LeaderboardSortKey,
  maxEntries = 20
): Promise<LeaderboardEntry[]> {
  const queryLimit = Math.max(1, Math.min(50, Math.floor(maxEntries) >= 20 ? 50 : maxEntries));
  const path = LEADERBOARD_COLLECTION;
  try {
    const q = query(
      collection(db, path),
      where('bestScore', '>=', 0),
      orderBy('bestScore', 'desc'),
      limit(queryLimit)
    );
    const snap = await getDocs(q);
    const entries = snap.docs.map((d) => parseEntryDoc(d.data(), d.id));
    return sortLeaderboardEntries(entries, sortBy, maxEntries);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function submitLeaderboardEntrySerialized(
  uid: string,
  input: LeaderboardSubmissionInput
): Promise<LeaderboardEntry> {
  const payload = prepareLeaderboardPayload(uid, input);
  const docPath = `${LEADERBOARD_COLLECTION}/${uid}`;
  const ref = doc(db, LEADERBOARD_COLLECTION, uid);

  let currentOp: OperationType = OperationType.GET;

  try {
    return await runTransaction(db, async (tx) => {
      currentOp = OperationType.GET;
      const existingSnap = await tx.get(ref);

      if (existingSnap.exists()) {
        const rawExisting = existingSnap.data();
        const prev = parseEntryDoc(rawExisting, uid);
        const merged = {
          playerName: payload.playerName,
          sectId: payload.sectId,
          bestScore: Math.max(prev.bestScore, payload.bestScore),
          bestEndlessWave: Math.max(prev.bestEndlessWave, payload.bestEndlessWave),
          bestCombo: Math.max(prev.bestCombo, payload.bestCombo),
          difficultyTier:
            payload.bestScore >= prev.bestScore && payload.bestEndlessWave >= prev.bestEndlessWave
              ? payload.difficultyTier
              : (Math.max(prev.difficultyTier, payload.difficultyTier) as DifficultyTier),
          level: Math.max(prev.level, payload.level),
          combatPower: Math.max(prev.combatPower, payload.combatPower),
        };

        const hasRankFields =
          typeof rawExisting.level === 'number' && typeof rawExisting.combatPower === 'number';
        const unchanged =
          hasRankFields &&
          merged.playerName === prev.playerName &&
          merged.sectId === prev.sectId &&
          merged.bestScore === prev.bestScore &&
          merged.bestEndlessWave === prev.bestEndlessWave &&
          merged.bestCombo === prev.bestCombo &&
          merged.difficultyTier === prev.difficultyTier &&
          merged.level === prev.level &&
          merged.combatPower === prev.combatPower;

        if (unchanged) {
          return prev;
        }

        currentOp = OperationType.UPDATE;
        tx.update(ref, {
          ...merged,
          updatedAt: serverTimestamp(),
        });

        return {
          uid,
          ...merged,
          updatedAtMs: Date.now(),
        };
      }

      currentOp = OperationType.CREATE;
      tx.set(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        ...payload,
        updatedAtMs: Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, currentOp, docPath);
  }
}

export async function submitLeaderboardEntry(
  input: LeaderboardSubmissionInput
): Promise<LeaderboardEntry> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先使用 Google 账号登录再上传战绩');
  }
  if (!user.emailVerified) {
    throw new Error('当前账号邮箱尚未验证，无法写入排行榜');
  }

  const previous = pendingByUid.get(user.uid) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(() => submitLeaderboardEntrySerialized(user.uid, input));
  const tail = next.then(
    () => undefined,
    () => undefined
  );
  pendingByUid.set(user.uid, tail);

  try {
    return await next;
  } finally {
    if (pendingByUid.get(user.uid) === tail) {
      pendingByUid.delete(user.uid);
    }
  }
}

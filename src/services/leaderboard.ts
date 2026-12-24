import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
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

  const payload = prepareLeaderboardPayload(user.uid, input);
  const docPath = `${LEADERBOARD_COLLECTION}/${user.uid}`;
  const ref = doc(db, LEADERBOARD_COLLECTION, user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap.exists()) {
    const prev = parseEntryDoc(existingSnap.data(), user.uid);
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
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(ref, merged);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
    return {
      uid: user.uid,
      playerName: merged.playerName,
      sectId: merged.sectId,
      bestScore: merged.bestScore,
      bestEndlessWave: merged.bestEndlessWave,
      bestCombo: merged.bestCombo,
      difficultyTier: merged.difficultyTier,
      updatedAtMs: Date.now(),
    };
  }

  const freshDoc = {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(ref, freshDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    ...payload,
    updatedAtMs: Date.now(),
  };
}

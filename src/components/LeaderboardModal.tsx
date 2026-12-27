import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Award, Check, LogIn, LogOut, RefreshCw, Trophy, Upload, X } from 'lucide-react';
import { SECTS } from '../game/data/sects';
import { getCombatPowerTier } from '../game/engine/combatPower';
import { getPlayerLevel } from '../game/engine/levelSystem';
import {
  LeaderboardEntry,
  LeaderboardSortKey,
  sanitizePlayerName,
} from '../game/engine/leaderboardRules';
import { HudSnapshot } from '../game/types';
import { signInForLeaderboard, signOutFirebase } from '../services/firebase';
import { fetchLeaderboard, submitLeaderboardEntry } from '../services/leaderboard';

interface LeaderboardModalProps {
  hud: HudSnapshot;
  firebaseUser: User | null;
  onChangePlayerName: (name: string) => void;
  onClose: () => void;
}

export function LeaderboardModal({
  hud,
  firebaseUser,
  onChangePlayerName,
  onClose,
}: LeaderboardModalProps) {
  const [sortBy, setSortBy] = useState<LeaderboardSortKey>(
    hud.gameMode === 'endless' ? 'bestEndlessWave' : 'bestScore'
  );
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [nameInput, setNameInput] = useState(hud.saveProgress.playerName || '江湖少侠');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const playerLvl = getPlayerLevel(hud.totalXp);

  useEffect(() => {
    setNameInput(hud.saveProgress.playerName || '江湖少侠');
  }, [hud.saveProgress.playerName]);

  const loadEntries = useCallback(async (tab: LeaderboardSortKey) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const list = await fetchLeaderboard(tab, 20);
      setEntries(list);
    } catch {
      setErrorMessage('读取江湖风云榜失败，请检查网络或稍后重试。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEntries(sortBy);
  }, [sortBy, loadEntries]);

  const handleSaveName = () => {
    const cleaned = sanitizePlayerName(nameInput);
    setNameInput(cleaned);
    onChangePlayerName(cleaned);
    setStatusMessage(`已改名号为「${cleaned}」`);
  };

  const handleSyncRecord = async () => {
    const cleaned = sanitizePlayerName(nameInput);
    setNameInput(cleaned);
    onChangePlayerName(cleaned);
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await submitLeaderboardEntry({
        playerName: cleaned,
        sectId: hud.sectId,
        bestScore: hud.bestScore,
        bestEndlessWave: hud.bestEndlessWave,
        bestCombo: hud.bestCombo,
        difficultyTier: hud.difficultyTier,
        level: playerLvl,
        combatPower: hud.combatPower,
      });
      setStatusMessage('战绩已镌刻至江湖风云榜！');
      await loadEntries(sortBy);
    } catch (err) {
      setErrorMessage(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : '上传战绩失败，请确认账号已登录且权限正常。'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInAndSync = async () => {
    setSigningIn(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const signedIn = await signInForLeaderboard();
      if (signedIn.emailVerified) {
        const cleaned = sanitizePlayerName(nameInput);
        setNameInput(cleaned);
        onChangePlayerName(cleaned);
        await submitLeaderboardEntry({
          playerName: cleaned,
          sectId: hud.sectId,
          bestScore: hud.bestScore,
          bestEndlessWave: hud.bestEndlessWave,
          bestCombo: hud.bestCombo,
          difficultyTier: hud.difficultyTier,
          level: playerLvl,
          combatPower: hud.combatPower,
        });
        setStatusMessage('登录成功，个人战绩已同步至排行榜！');
        await loadEntries(sortBy);
      } else {
        setStatusMessage('已登录，当前邮箱尚未完成验证，暂仅可浏览榜单。');
      }
    } catch {
      setErrorMessage('登录未完成或弹窗被拦截，请允许弹窗后重试。');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setStatusMessage('已退出榜上账号。');
  };

  const isVerified = Boolean(firebaseUser && firebaseUser.emailVerified);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(12, 18, 17, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="江湖风云榜"
    >
      <div className="wuxia-scroll flex max-h-[90dvh] w-full max-w-2xl flex-col border-2 border-[#cfa041]/65 bg-[#17201e] text-[#f2ebdc] shadow-2xl landscape-phone:max-h-[95dvh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#cfa041]/25 px-5 py-4 landscape-phone:px-4 landscape-phone:py-2">
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 shrink-0 text-[#e8bd63] landscape-phone:h-5 landscape-phone:w-5" />
            <div>
              <h2 className="font-calligraphy text-2xl tracking-widest text-[#e8bd63] sm:text-3xl landscape-phone:text-xl">
                江湖风云榜
              </h2>
              <p className="text-xs text-[#9ba8a3] landscape-phone:text-[11px]">
                全服侠客无尽阵次、巅峰战绩、等级与综合战力榜（仅记录江湖名号与战绩）
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadEntries(sortBy)}
              aria-label="刷新榜单"
              title="刷新榜单"
              className="cursor-pointer border border-[#cfa041]/35 p-1.5 text-[#c8cfc9] hover:border-[#e8bd63] hover:text-[#f2ebdc]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭排行榜"
              className="cursor-pointer border border-[#cfa041]/35 p-1.5 text-[#c8cfc9] hover:border-[#e8bd63] hover:text-[#f2ebdc]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Sort Tabs */}
        <div className="grid grid-cols-2 border-b border-[#cfa041]/25 bg-[#121918] sm:grid-cols-4 landscape-phone:grid-cols-4">
          <button
            type="button"
            data-leaderboard-tab="bestEndlessWave"
            onClick={() => setSortBy('bestEndlessWave')}
            className={`cursor-pointer py-2.5 text-xs font-bold tracking-wider transition-colors sm:text-sm landscape-phone:py-1.5 landscape-phone:text-xs ${
              sortBy === 'bestEndlessWave'
                ? 'border-b-2 border-[#e8bd63] bg-[#1e2926] text-[#e8bd63]'
                : 'text-[#9ba8a3] hover:text-[#f2ebdc]'
            }`}
          >
            无尽波次榜
          </button>
          <button
            type="button"
            data-leaderboard-tab="bestScore"
            onClick={() => setSortBy('bestScore')}
            className={`cursor-pointer py-2.5 text-xs font-bold tracking-wider transition-colors sm:text-sm landscape-phone:py-1.5 landscape-phone:text-xs ${
              sortBy === 'bestScore'
                ? 'border-b-2 border-[#e8bd63] bg-[#1e2926] text-[#e8bd63]'
                : 'text-[#9ba8a3] hover:text-[#f2ebdc]'
            }`}
          >
            江湖战绩榜
          </button>
          <button
            type="button"
            data-leaderboard-tab="level"
            onClick={() => setSortBy('level')}
            className={`cursor-pointer py-2.5 text-xs font-bold tracking-wider transition-colors sm:text-sm landscape-phone:py-1.5 landscape-phone:text-xs ${
              sortBy === 'level'
                ? 'border-b-2 border-[#e8bd63] bg-[#1e2926] text-[#e8bd63]'
                : 'text-[#9ba8a3] hover:text-[#f2ebdc]'
            }`}
          >
            侠客等级榜
          </button>
          <button
            type="button"
            data-leaderboard-tab="combatPower"
            onClick={() => setSortBy('combatPower')}
            className={`cursor-pointer py-2.5 text-xs font-bold tracking-wider transition-colors sm:text-sm landscape-phone:py-1.5 landscape-phone:text-xs ${
              sortBy === 'combatPower'
                ? 'border-b-2 border-[#e8bd63] bg-[#1e2926] text-[#e8bd63]'
                : 'text-[#9ba8a3] hover:text-[#f2ebdc]'
            }`}
          >
            综合战力榜
          </button>
        </div>

        {/* Personal Card & Sync Controls */}
        <div className="border-b border-[#cfa041]/20 bg-[#121a18] px-5 py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <label
                htmlFor="leaderboard-player-name"
                className="text-xs font-medium text-[#c8cfc9]"
              >
                侠客名号
              </label>
              <input
                id="leaderboard-player-name"
                type="text"
                maxLength={20}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={handleSaveName}
                placeholder="输入江湖名号"
                className="w-36 border border-[#cfa041]/40 bg-[#17201e] px-2.5 py-1 text-xs text-[#f2ebdc] focus:border-[#e8bd63] focus:outline-none sm:w-44"
              />
              <button
                type="button"
                onClick={handleSaveName}
                title="保存名号"
                className="cursor-pointer border border-[#cfa041]/35 bg-[#1e2926] px-2 py-1 text-xs text-[#e8bd63] hover:border-[#e8bd63]"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isVerified ? (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSyncRecord()}
                    className="flex cursor-pointer items-center gap-1.5 border border-[#8e281f] bg-[#b9382c] px-3 py-1.5 text-xs font-bold text-[#f2ebdc] hover:bg-[#9f2e24] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{submitting ? '同步中...' : '同步我的战绩'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="退出账号"
                    className="flex cursor-pointer items-center gap-1 border border-[#cfa041]/30 px-2.5 py-1.5 text-xs text-[#9ba8a3] hover:text-[#f2ebdc]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>退出</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleSignInAndSync()}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#8e281f] bg-[#b9382c] px-3 py-1.5 text-xs font-bold text-[#f2ebdc] hover:bg-[#9f2e24] disabled:opacity-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{signingIn ? '登录中...' : 'Google 登录并上榜'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="tabular-nums mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#9ba8a3]">
            <span>
              等级 <strong className="text-[#f2ebdc]">Lv.{playerLvl}</strong>
            </span>
            <span>·</span>
            <span>
              战力 <strong className="text-[#e8bd63]">{hud.combatPower}</strong>
            </span>
            <span>·</span>
            <span>
              无尽第 <strong className="text-[#e8bd63]">{hud.bestEndlessWave}</strong> 阵
            </span>
            <span>·</span>
            <span>
              最高战绩 <strong className="text-[#f2ebdc]">{hud.bestScore}</strong>
            </span>
            <span>·</span>
            <span>
              最高连击 <strong className="text-[#53b597]">{hud.bestCombo}</strong>
            </span>
          </div>

          {statusMessage && (
            <div className="mt-2 border border-[#53b597]/45 bg-[#152822] px-2.5 py-1 text-xs text-[#a8f0dc]">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div className="mt-2 border border-[#df4d3f]/55 bg-[#2b1817] px-2.5 py-1 text-xs text-[#ffd2cc]">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Rankings Table */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#9ba8a3]">正在读取江湖风云榜...</div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#9ba8a3]">
              风云榜尚虚席以待，登录并开启挑战即可率先留名！
            </div>
          ) : (
            <div className="space-y-1.5">
              {entries.map((entry, index) => {
                const rank = index + 1;
                const isSelf = Boolean(firebaseUser && entry.uid === firebaseUser.uid);
                const sect = SECTS[entry.sectId] ?? SECTS.huashan;
                const rankColor =
                  rank === 1
                    ? 'border-[#e8bd63] bg-[#3a2f17] text-[#ffd978]'
                    : rank === 2
                      ? 'border-[#94a3b8] bg-[#222b33] text-[#e2e8f0]'
                      : rank === 3
                        ? 'border-[#d98a36] bg-[#312214] text-[#f6ba79]'
                        : 'border-[#cfa041]/25 bg-[#121918] text-[#9ba8a3]';

                return (
                  <div
                    key={entry.uid}
                    data-leaderboard-row={rank}
                    className={`flex items-center justify-between gap-2 border px-3 py-2 text-xs sm:text-sm ${
                      isSelf
                        ? 'border-[#53b597]/75 bg-[#162a24]'
                        : 'border-[#cfa041]/20 bg-[#121918]/85'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`tabular-nums flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold ${rankColor}`}
                      >
                        {rank <= 3 ? <Award className="h-3.5 w-3.5" /> : rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif-wuxia truncate font-bold text-[#f2ebdc]">
                            {entry.playerName}
                          </span>
                          {isSelf && (
                            <span className="border border-[#53b597]/60 px-1 text-[10px] text-[#8ef2d5]">
                              本尊
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#9ba8a3]">
                          {sect.name} · Lv.{entry.level} · 战力 {entry.combatPower} · 连击 {entry.bestCombo}
                        </div>
                      </div>
                    </div>

                    <div className="tabular-nums shrink-0 text-right">
                      {sortBy === 'bestEndlessWave' ? (
                        <>
                          <div className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
                            第 {entry.bestEndlessWave} 阵
                          </div>
                          <div className="text-[11px] text-[#9ba8a3]">
                            战绩 {entry.bestScore}
                          </div>
                        </>
                      ) : sortBy === 'level' ? (
                        <>
                          <div className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
                            Lv.{entry.level}
                          </div>
                          <div className="text-[11px] text-[#9ba8a3]">
                            战力 {entry.combatPower}
                          </div>
                        </>
                      ) : sortBy === 'combatPower' ? (
                        <>
                          <div className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
                            {entry.combatPower} 战力
                          </div>
                          <div className="text-[11px] text-[#9ba8a3]">
                            Lv.{entry.level} · {getCombatPowerTier(entry.combatPower).label}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
                            {entry.bestScore} 分
                          </div>
                          <div className="text-[11px] text-[#9ba8a3]">
                            无尽第 {entry.bestEndlessWave} 阵
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

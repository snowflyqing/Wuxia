import { useState } from 'react';
import { FileText, ShieldCheck, Sparkles, X } from 'lucide-react';

interface InfoModalProps {
  onClose: () => void;
}

type InfoTab = 'privacy' | 'terms' | 'changelog';

const CHANGELOG_ITEMS: Array<{ version: string; date: string; highlights: string[] }> = [
  {
    version: 'v1.0.0 正式发布版',
    date: '2026-12-27',
    highlights: [
      '开放苍岳问剑台、绯樱渡口、啸风山庄、赤霄古坛、断云崖顶、古刹梵音阁六大关卡与三档难度。',
      '实装 14 章主线篇章与 5 项江湖悬赏任务，含进度追踪条与奖励一键领取。',
      '新增六图专属红色「仙品」三件套装备，仅限闯关难度 3 首领极低概率掉落，凑齐三件激活强力共鸣。',
      '完善四派技能、经脉修炼、奇遇石碑、无尽阵法模式、MOD 工坊与实时联机切磋。',
      '支持离线缓存（PWA 添加到主屏幕）、本地 JSON 存档导入导出与 Google 云端硬盘备份。',
    ],
  },
];

export function InfoModal({ onClose }: InfoModalProps) {
  const [tab, setTab] = useState<InfoTab>('privacy');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1614]/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col border-2 border-[#cfa041]/65 bg-[#f2ebdc] text-[#17201e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#17201e]/15 bg-[#17201e] px-4 py-3 text-[#f2ebdc]">
          <div>
            <h2 id="info-modal-title" className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e8bd63]">
              隐私说明 · 用户条款 · 更新日志
            </h2>
            <p className="text-[11px] text-[#b7c2be]">剑影江湖录 · Blade Shadow</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭隐私与说明弹窗"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#cfa041]/40 text-[#f2ebdc] transition-colors hover:border-[#e8bd63] hover:bg-[#24322f]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-[#17201e]/15 bg-[#e6dcc6]" role="tablist" aria-label="说明分类">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            onClick={() => setTab('privacy')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              tab === 'privacy'
                ? 'border-[#b9382c] bg-[#f2ebdc] text-[#8e281f]'
                : 'border-transparent text-[#4a5c58] hover:text-[#17201e]'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>隐私政策</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'terms'}
            onClick={() => setTab('terms')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              tab === 'terms'
                ? 'border-[#b9382c] bg-[#f2ebdc] text-[#8e281f]'
                : 'border-transparent text-[#4a5c58] hover:text-[#17201e]'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>用户条款</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'changelog'}
            onClick={() => setTab('changelog')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              tab === 'changelog'
                ? 'border-[#b9382c] bg-[#f2ebdc] text-[#8e281f]'
                : 'border-transparent text-[#4a5c58] hover:text-[#17201e]'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>更新日志</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-[#2e3c39] sm:text-sm">
          {tab === 'privacy' && (
            <>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">1. 本地存档与离线缓存</h3>
                <p>
                  您的游戏进度、角色修为、装备行囊、经脉与任务记录默认仅保存在您当前设备的浏览器本地存储（localStorage）中。本应用不会在未经授权的情况下上传您的本地存档。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">2. Google 登录与排行榜数据</h3>
                <p>
                  使用全服排行榜为可选功能。当您主动使用 Google 账号登录并提交战绩时，排行榜仅会公开展示您的侠客昵称、所选门派、等级、战力、最高战绩、最高连击与无尽阵波，不会公开展示您的邮箱地址或账号私密信息。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">3. Google 云端硬盘备份</h3>
                <p>
                  云备份仅在您主动点击授权后启用，用于将您的游戏存档写入或读取到您个人 Google Drive 中由本应用创建的备份文件。您可随时在 Google 账号设置中撤销授权，或改用「本地 JSON 导入 / 导出」。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">4. 在线联机切磋</h3>
                <p>
                  进入联机房间时，仅会向同房间玩家实时转发您的侠客昵称、门派、位置、战斗动作及您主动发送的聊天消息；服务器不会长期留存聊天记录或联机房间状态。
                </p>
              </section>
            </>
          )}

          {tab === 'terms' && (
            <>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">1. 游戏使用与公平竞技</h3>
                <p>
                  本作品为免费网页动作角色扮演游戏。请在联机切磋及排行榜中保持文明交流，不得利用恶意刷分、违规昵称、刷屏消息或攻击服务端接口影响他人体验。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">2. 存档安全提醒</h3>
                <p>
                  清理浏览器缓存、切换设备或使用无痕模式可能导致本地存档丢失。建议定期通过主界面「备份」入口导出本地 JSON 存档或同步至云端硬盘。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">3. 服务可用性与更新</h3>
                <p>
                  游戏数值、关卡、装备掉落与联机规则可能随版本更新进行平衡调整。由于网络波动或浏览器兼容性导致的短暂联机中断，请尝试重新进入房间或刷新页面。
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-serif-wuxia text-sm font-bold text-[#17201e] sm:text-base">4. 问题反馈</h3>
                <p>
                  如遇界面错位、存档异常或有改进建议，欢迎在应用分享/发布页面留言反馈；反馈异常时可附带导出的问题截图与所在关卡信息以便快速排查。
                </p>
              </section>
            </>
          )}

          {tab === 'changelog' && (
            <div className="space-y-3">
              {CHANGELOG_ITEMS.map((release) => (
                <article
                  key={release.version}
                  className="border border-[#17201e]/15 bg-[#faf6ee] p-3.5 shadow-sm"
                >
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#17201e]/10 pb-1.5">
                    <h3 className="font-serif-wuxia text-sm font-bold text-[#8e281f] sm:text-base">
                      {release.version}
                    </h3>
                    <span className="tabular-nums text-[11px] font-medium text-[#5a6c68]">
                      {release.date}
                    </span>
                  </div>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-[#2e3c39] sm:text-sm">
                    {release.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#17201e]/15 bg-[#e6dcc6] px-5 py-2.5 text-[11px] text-[#4a5c58]">
          <span>当前版本：v1.0.0 · 离线可用</span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#17201e]/40 bg-[#17201e] px-4 py-1.5 text-xs font-bold text-[#f2ebdc] transition-colors hover:bg-[#2a3835]"
          >
            我已知晓
          </button>
        </div>
      </div>
    </div>
  );
}

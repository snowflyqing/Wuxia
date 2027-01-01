import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { BUILT_IN_MODS, CUSTOM_MOD_TEMPLATE, validateModJson } from '../game/data/mods';
import { HudSnapshot, WuxiaModConfig } from '../game/types';

interface ModModalProps {
  hud: HudSnapshot;
  onToggleMod: (modId: string) => void;
  onAddCustomMod: (mod: WuxiaModConfig) => void;
  onRemoveCustomMod: (modId: string) => void;
  onClose: () => void;
}

export function ModModal({
  hud,
  onToggleMod,
  onAddCustomMod,
  onRemoveCustomMod,
  onClose,
}: ModModalProps) {
  const [jsonText, setJsonText] = useState(JSON.stringify(CUSTOM_MOD_TEMPLATE, null, 2));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const activeSet = new Set(hud.saveProgress.activeModIds);
  const allMods = [...BUILT_IN_MODS, ...hud.saveProgress.customMods];

  const handleInstall = () => {
    setError('');
    setNotice('');
    const res = validateModJson(jsonText);
    if (!res.ok || !res.mod) {
      setError(res.error ?? 'MOD 格式校验失败');
      return;
    }
    onAddCustomMod(res.mod);
    setNotice(`已校验并启用「${res.mod.name}」，即时生效！`);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="MOD工坊"
    >
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[95dvh]">
        <div className="flex shrink-0 items-center justify-between border-b border-[#c9a227]/30 px-5 py-3.5 landscape-phone:px-4 landscape-phone:py-2">
          <div>
            <h2 className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e2be4c] landscape-phone:text-base">
              模块化引擎 · MOD工坊
            </h2>
            <p className="text-xs text-[#b8c7d9] landscape-phone:text-[11px]">
              开关内置规则模组，或粘贴 JSON 自定义物理摩擦、击退、顿帧、伤害与天气氛围
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭MOD工坊"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#f2e8d5] hover:bg-[#1b3a5c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="wuxia-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2 landscape-phone:grid-cols-2 landscape-phone:gap-3 landscape-phone:p-3">
          {/* Active & Built-in Mods List */}
          <div className="space-y-2.5">
            <h3 className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
              已安装模组 ({activeSet.size} 启用)
            </h3>
            {allMods.map((mod) => {
              const enabled = activeSet.has(mod.id);
              return (
                <div
                  key={mod.id}
                  className={`border p-3 transition-colors ${
                    enabled
                      ? 'border-[#e8bd63]/70 bg-[#222d26]'
                      : 'border-[#cfa041]/20 bg-[#121918]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-serif-wuxia text-sm font-bold text-[#f2ebdc]">
                        {mod.name}
                        <span className="ml-2 text-[11px] font-normal text-[#96a6a1]">
                          {mod.author}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#b8c4c0]">{mod.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {!mod.builtIn && (
                        <button
                          type="button"
                          aria-label={`删除 ${mod.name}`}
                          onClick={() => onRemoveCustomMod(mod.id)}
                          className="cursor-pointer border border-[#df4d3f]/40 p-1 text-[#ff968a] hover:bg-[#381d1d]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleMod(mod.id)}
                        className={`cursor-pointer border px-2.5 py-1 text-xs font-medium ${
                          enabled
                            ? 'border-[#53b597] bg-[#1e4036] text-[#a8f0dc]'
                            : 'border-[#4a5c58] bg-[#1b2624] text-[#b7c2be]'
                        }`}
                      >
                        {enabled ? '已启用' : '启用'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom JSON Mod Authoring */}
          <div className="flex flex-col space-y-2.5">
            <h3 className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
              自制 / 导入 JSON MOD
            </h3>
            <label htmlFor="custom-mod-json" className="sr-only">
              自定义MOD JSON配置
            </label>
            <textarea
              id="custom-mod-json"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={13}
              spellCheck={false}
              className="wuxia-scroll w-full flex-1 border border-[#cfa041]/30 bg-[#101615] p-3 font-mono text-xs text-[#dce5e2] outline-none focus:border-[#e8bd63]"
            />
            {error && (
              <div className="border border-[#df4d3f]/50 bg-[#321b1b] px-3 py-1.5 text-xs text-[#ffb4ab]">
                {error}
              </div>
            )}
            {notice && (
              <div className="border border-[#53b597]/50 bg-[#193029] px-3 py-1.5 text-xs text-[#a8f0dc]">
                {notice}
              </div>
            )}
            <button
              type="button"
              onClick={handleInstall}
              className="font-serif-wuxia cursor-pointer border border-[#8e281f] bg-[#b9382c] py-2 text-sm font-bold tracking-wider text-[#f2ebdc] hover:bg-[#9f2e24]"
            >
              校验并载入MOD
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

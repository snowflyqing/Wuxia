import { memo, useRef, useState } from 'react';
import { Shield, Sparkles, Swords, Wind } from 'lucide-react';
import { SECTS } from '../game/data/sects';
import { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  onMoveVector: (vx: number, vy: number) => void;
  onAction: (action: 'attack' | 'skill' | 'skill2' | 'skill3' | 'ultimate' | 'parry' | 'dash') => void;
  onTriggerQiyu: () => void;
}

const JOYSTICK_MAX_RADIUS = 38;
const DEADZONE = 0.14;

/**
 * Thumb-friendly MOBA/ARPG mobile controls:
 * - Left floating pointer-captured virtual joystick with spring-back
 * - Right arc of instant zero-latency martial action buttons (Attack/Skill/Parry/Dash)
 * - Contextual Qiyu button when standing near the glowing stele
 */
export const MobileControls = memo(function MobileControls({
  hud,
  onMoveVector,
  onAction,
  onTriggerQiyu,
}: MobileControlsProps) {
  const sect = SECTS[hud.sectId];
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const canCastSkill = hud.skillCooldown <= 0.05 && hud.neili >= hud.neiliCost;
  const canCastSecondary =
    hud.secondarySkillCooldown <= 0.05 && hud.neili >= hud.secondarySkillNeiliCost;
  const canCastHeavy =
    hud.heavySkillCooldown <= 0.05 && hud.neili >= hud.heavySkillNeiliCost;
  const canCastUltimate =
    Boolean(hud.ultimateName) &&
    hud.ultimateCooldown <= 0.05 &&
    hud.neili >= hud.ultimateNeiliCost;
  const dashReady = hud.dashCooldown <= 0.05 && hud.neili >= hud.dashNeiliCost;

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxRadius = Math.max(24, Math.min(JOYSTICK_MAX_RADIUS, rect.width * 0.34));
    const clampedDist = Math.min(maxRadius, dist);
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    setKnob({ x: kx, y: ky, active: true });

    const normMag = clampedDist / maxRadius;
    if (normMag < DEADZONE) {
      onMoveVector(0, 0);
    } else {
      const scaled = (normMag - DEADZONE) / (1 - DEADZONE);
      onMoveVector(Math.cos(angle) * scaled, Math.sin(angle) * scaled);
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMoveVector(0, 0);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  const handleBtnDown =
    (action: 'attack' | 'skill' | 'skill2' | 'skill3' | 'ultimate' | 'parry' | 'dash') =>
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onAction(action);
    };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between"
      style={{
        paddingLeft: 'max(14px, env(safe-area-inset-left))',
        paddingRight: 'max(14px, env(safe-area-inset-right))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left Thumb Virtual Joystick */}
      <div
        ref={baseRef}
        data-testid="mobile-joystick"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className={`pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 transition-colors landscape-phone:h-24 landscape-phone:w-24 ${
          knob.active
            ? 'border-[#e2be4c]/90 bg-[#0f2136]/65'
            : 'border-[#c9a227]/55 bg-[#0f2136]/42'
        }`}
      >
        {/* Subtle cardinal direction tick marks */}
        <span className="pointer-events-none absolute top-1.5 h-2 w-0.5 bg-[#c9a227]/55" />
        <span className="pointer-events-none absolute bottom-1.5 h-2 w-0.5 bg-[#c9a227]/55" />
        <span className="pointer-events-none absolute left-1.5 h-0.5 w-2 bg-[#c9a227]/55" />
        <span className="pointer-events-none absolute right-1.5 h-0.5 w-2 bg-[#c9a227]/55" />

        {/* Inner thumb knob */}
        <div
          className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 transition-transform duration-75 landscape-phone:h-10 landscape-phone:w-10 ${
            knob.active
              ? 'border-[#f4d78b] bg-[#c9a227]/88 shadow-[0_0_14px_rgba(226,190,76,0.55)]'
              : 'border-[#c9a227]/75 bg-[#1b3a5c]/88'
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        >
          <span className="font-serif-wuxia text-xs font-bold text-[#f2e8d5]">行</span>
        </div>
      </div>

      {/* Right Thumb Arc Action Cluster */}
      <div className="pointer-events-auto relative h-44 w-56 touch-none select-none landscape-phone:h-[158px] landscape-phone:w-[174px]">
        {/* Contextual Qiyu Trigger */}
        {hud.nearQiyu && !hud.qiyuTriggered && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-btn-qiyu"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTriggerQiyu();
            }}
            className="font-serif-wuxia pointer-events-auto absolute -top-11 right-0 flex items-center gap-1 border-2 border-[#c9a227] bg-[#102338]/95 px-3 py-1.5 text-xs font-bold text-[#e2be4c] shadow-lg active:scale-95 landscape-phone:fixed landscape-phone:bottom-3 landscape-phone:left-1/2 landscape-phone:right-auto landscape-phone:top-auto landscape-phone:-translate-x-1/2 landscape-phone:px-3 landscape-phone:py-1"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>参悟奇遇</span>
          </button>
        )}

        {/* Primary Attack Button (bottom-right anchor) */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-attack"
          aria-label="连击剑招"
          onPointerDown={handleBtnDown('attack')}
          className="absolute bottom-1 right-1 flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full border-2 border-[#e2be4c] bg-[#d64541]/92 text-[#f2e8d5] shadow-lg active:scale-95 active:bg-[#b8322e] landscape-phone:bottom-0 landscape-phone:right-0 landscape-phone:h-[62px] landscape-phone:w-[62px]"
        >
          <Swords className="h-6 w-6 landscape-phone:h-5 landscape-phone:w-5" />
          <span className="font-serif-wuxia mt-0.5 text-[11px] font-bold landscape-phone:text-[10px]">出招</span>
        </button>

        {/* Skill Button (upper-right arc) */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-skill"
          aria-label={hud.skillName}
          onPointerDown={handleBtnDown('skill')}
          className={`absolute right-2 top-1 flex h-[54px] w-[54px] flex-col items-center justify-center overflow-hidden rounded-full border-2 text-[#f2e8d5] shadow-md active:scale-95 landscape-phone:bottom-[74px] landscape-phone:right-[2px] landscape-phone:top-auto landscape-phone:h-11 landscape-phone:w-11 ${
            canCastSkill
              ? 'border-[#e2be4c] bg-[#1b3a5c]/92'
              : 'border-[#3a5573] bg-[#0b1827]/80 text-[#8fa2b8]'
          }`}
        >
          {hud.skillCooldown > 0.05 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
              style={{
                height: `${Math.min(100, (hud.skillCooldown / Math.max(0.1, hud.skillMaxCooldown)) * 100)}%`,
              }}
            />
          )}
          <Sparkles className="relative z-10 h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" style={{ color: sect.accentColor }} />
          <span className="relative z-10 text-[10px] font-bold landscape-phone:text-[9px]">
            {hud.skillCooldown > 0.05 ? `${hud.skillCooldown.toFixed(1)}` : '技能'}
          </span>
        </button>

        {/* Fast Secondary Skill Button */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-skill2"
          aria-label={hud.secondarySkillName}
          onPointerDown={handleBtnDown('skill2')}
          className={`absolute bottom-[78px] right-[68px] flex h-[48px] w-[48px] flex-col items-center justify-center overflow-hidden rounded-full border-2 text-[#f2e8d5] shadow-md active:scale-95 landscape-phone:bottom-[57px] landscape-phone:right-[55px] landscape-phone:h-11 landscape-phone:w-11 ${
            canCastSecondary
              ? 'border-[#e2be4c]/90 bg-[#14304d]/92'
              : 'border-[#3a5573] bg-[#0b1827]/80 text-[#8fa2b8]'
          }`}
        >
          {hud.secondarySkillCooldown > 0.05 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
              style={{
                height: `${Math.min(100, (hud.secondarySkillCooldown / Math.max(0.1, hud.secondarySkillMaxCooldown)) * 100)}%`,
              }}
            />
          )}
          <span
            className="font-serif-wuxia relative z-10 text-[10px] font-bold"
            style={{ color: hud.secondarySkillColor }}
          >
            {hud.secondarySkillCooldown > 0.05 ? `${hud.secondarySkillCooldown.toFixed(1)}` : '快招'}
          </span>
        </button>

        {/* Heavy Control/AoE Skill Button */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-skill3"
          aria-label={hud.heavySkillName}
          onPointerDown={handleBtnDown('skill3')}
          className={`absolute right-[66px] top-0 flex h-[48px] w-[48px] flex-col items-center justify-center overflow-hidden rounded-full border-2 text-[#f2e8d5] shadow-md active:scale-95 landscape-phone:bottom-[82px] landscape-phone:right-[108px] landscape-phone:top-auto landscape-phone:h-11 landscape-phone:w-11 ${
            canCastHeavy
              ? 'border-[#e2be4c]/90 bg-[#2a2238]/92'
              : 'border-[#3a5573] bg-[#0b1827]/80 text-[#8fa2b8]'
          }`}
        >
          {hud.heavySkillCooldown > 0.05 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
              style={{
                height: `${Math.min(100, (hud.heavySkillCooldown / Math.max(0.1, hud.heavySkillMaxCooldown)) * 100)}%`,
              }}
            />
          )}
          <span
            className="font-serif-wuxia relative z-10 text-[10px] font-bold"
            style={{ color: hud.heavySkillColor }}
          >
            {hud.heavySkillCooldown > 0.05 ? `${hud.heavySkillCooldown.toFixed(1)}` : '重技'}
          </span>
        </button>

        {/* Equipped Supreme Manual Ultimate Button (only rendered when equipped) */}
        {hud.ultimateName && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-btn-ultimate"
            aria-label={`绝学 ${hud.ultimateName}`}
            onPointerDown={handleBtnDown('ultimate')}
            className={`absolute -top-10 left-0 flex h-[54px] w-[54px] flex-col items-center justify-center overflow-hidden rounded-full border-2 text-[#f2e8d5] shadow-md active:scale-95 landscape-phone:bottom-[112px] landscape-phone:left-auto landscape-phone:right-[54px] landscape-phone:top-auto landscape-phone:h-11 landscape-phone:w-11 ${
              canCastUltimate
                ? 'border-[#f5d061] bg-[#362612]/95'
                : 'border-[#5c5033] bg-[#1a1610]/85 text-[#a89e85]'
            }`}
          >
            {hud.ultimateCooldown > 0.05 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
                style={{
                  height: `${Math.min(100, (hud.ultimateCooldown / Math.max(0.1, hud.ultimateMaxCooldown)) * 100)}%`,
                }}
              />
            )}
            <Sparkles className="relative z-10 h-4 w-4 text-[#f5d061] landscape-phone:h-3.5 landscape-phone:w-3.5" />
            <span className="relative z-10 text-[10px] font-bold landscape-phone:text-[9px]">
              {hud.ultimateCooldown > 0.05 ? `${hud.ultimateCooldown.toFixed(1)}` : '绝学'}
            </span>
          </button>
        )}

        {/* Parry Button (lower-left outer arc) */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-parry"
          aria-label="招架弹反"
          onPointerDown={handleBtnDown('parry')}
          className={`absolute left-3 top-6 flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border-2 shadow-md active:scale-95 landscape-phone:bottom-[26px] landscape-phone:left-auto landscape-phone:right-[126px] landscape-phone:top-auto landscape-phone:h-11 landscape-phone:w-11 ${
            hud.parryActive
              ? 'border-[#ffe28a] bg-[#4b3c1b]/95 text-[#fff4c8]'
              : 'border-[#c9a227]/85 bg-[#102338]/90 text-[#f2e8d5]'
          }`}
        >
          <Shield className="h-4 w-4 text-[#e2be4c] landscape-phone:h-3.5 landscape-phone:w-3.5" />
          <span className="text-[10px] font-bold landscape-phone:text-[9px]">招架</span>
        </button>

        {/* Dash / Qinggong Button (bottom-left inner arc) */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-btn-dash"
          aria-label="轻功身法"
          onPointerDown={handleBtnDown('dash')}
          className={`absolute bottom-1 left-2 flex h-[54px] w-[54px] flex-col items-center justify-center overflow-hidden rounded-full border-2 shadow-md active:scale-95 landscape-phone:bottom-[1px] landscape-phone:left-auto landscape-phone:right-[75px] landscape-phone:h-11 landscape-phone:w-11 ${
            dashReady
              ? 'border-[#499ec2] bg-[#13324d]/90 text-[#f2e8d5]'
              : 'border-[#3a5573] bg-[#0b1827]/80 text-[#8fa2b8]'
          }`}
        >
          {hud.dashCooldown > 0.05 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60"
              style={{
                height: `${Math.min(100, (hud.dashCooldown / Math.max(0.1, hud.dashMaxCooldown)) * 100)}%`,
              }}
            />
          )}
          <Wind className="relative z-10 h-4 w-4 text-[#499ec2] landscape-phone:h-3.5 landscape-phone:w-3.5" />
          <span className="relative z-10 text-[10px] font-bold landscape-phone:text-[9px]">
            {hud.dashCooldown > 0.05 ? `${hud.dashCooldown.toFixed(1)}` : `${hud.dashNeiliCost}气`}
          </span>
        </button>
      </div>
    </div>
  );
});

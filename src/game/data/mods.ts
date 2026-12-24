import { WuxiaModConfig } from '../types';

export const BUILT_IN_MODS: WuxiaModConfig[] = [
  {
    id: 'mod_swift_blade',
    name: '狂风快剑',
    author: '华山剑阁',
    version: '1.0',
    description: '大幅提升出招攻速（+35%）与暴击率（+10%），还原疾风骤雨般的剑招节奏。',
    builtIn: true,
    combat: {
      attackSpeedMult: 1.35,
      critChanceBonus: 0.1,
    },
    physics: {
      hitstopMult: 0.85,
    },
  },
  {
    id: 'mod_heavy_mountain',
    name: '重击如岳',
    author: '玄铁工坊',
    version: '1.0',
    description: '击退力道翻倍、顿帧强化（1.45倍），刀刀到肉，将敌人狠狠撞向石柱！',
    builtIn: true,
    physics: {
      knockbackMult: 1.95,
      hitstopMult: 1.45,
      frictionMult: 0.82,
    },
    combat: {
      playerDamageMult: 1.18,
    },
  },
  {
    id: 'mod_night_rain',
    name: '江湖夜雨',
    author: '墨意轩',
    version: '1.0',
    description: '开启细雨纷飞的夜幕氛围，并增加飞花飘落与清冷意境。',
    builtIn: true,
    visual: {
      rainMood: true,
      petalBoost: true,
    },
  },
  {
    id: 'mod_grandmaster_trial',
    name: '宗师试炼',
    author: '光明顶议事堂',
    version: '1.0',
    description: '敌人血量 +45%、移速 +18%，但招架判定放宽 +0.05 秒，适合高手挑战极限。',
    builtIn: true,
    combat: {
      enemyHpMult: 1.45,
      enemySpeedMult: 1.18,
      parryWindowBonus: 0.05,
    },
  },
];

export const CUSTOM_MOD_TEMPLATE: WuxiaModConfig = {
  id: 'custom_sword_god',
  name: '剑神无双MOD',
  author: '江湖浪客',
  version: '1.0',
  description: '玩家自定义示例：提升 30% 伤害与 1.6 倍击退，略微降低地面摩擦营造滑步剑意。',
  physics: {
    frictionMult: 0.88,
    knockbackMult: 1.6,
    hitstopMult: 1.25,
  },
  combat: {
    playerDamageMult: 1.3,
    attackSpeedMult: 1.2,
    parryWindowBonus: 0.04,
    critChanceBonus: 0.12,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    enemyCountMult: 1.0,
  },
  visual: {
    rainMood: false,
    petalBoost: true,
  },
};

export function validateModJson(raw: string): {
  ok: boolean;
  mod?: WuxiaModConfig;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'JSON 格式错误，请检查引号与逗号。' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'MOD 配置必须是一个 JSON 对象。' };
  }

  const obj = parsed as Record<string, unknown>;
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
  if (!name) {
    return { ok: false, error: '缺少必填字段：name（MOD名称）。' };
  }

  const clampNum = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_')
      : `custom_${Date.now()}`;

  const phys = (obj.physics && typeof obj.physics === 'object'
    ? obj.physics
    : {}) as Record<string, unknown>;
  const combat = (obj.combat && typeof obj.combat === 'object'
    ? obj.combat
    : {}) as Record<string, unknown>;
  const visual = (obj.visual && typeof obj.visual === 'object'
    ? obj.visual
    : {}) as Record<string, unknown>;

  const mod: WuxiaModConfig = {
    id,
    name: name.slice(0, 24),
    author: typeof obj.author === 'string' ? obj.author.slice(0, 20) : '匿名侠客',
    version: typeof obj.version === 'string' ? obj.version.slice(0, 12) : '1.0',
    description:
      typeof obj.description === 'string' ? obj.description.slice(0, 120) : '自定义江湖规则扩展',
    builtIn: false,
    physics: {
      frictionMult: clampNum(phys.frictionMult, 0.4, 2.0, 1.0),
      knockbackMult: clampNum(phys.knockbackMult, 0.4, 3.0, 1.0),
      hitstopMult: clampNum(phys.hitstopMult, 0.3, 2.5, 1.0),
    },
    combat: {
      playerDamageMult: clampNum(combat.playerDamageMult, 0.4, 4.0, 1.0),
      attackSpeedMult: clampNum(combat.attackSpeedMult, 0.5, 2.5, 1.0),
      parryWindowBonus: clampNum(combat.parryWindowBonus, -0.05, 0.25, 0),
      critChanceBonus: clampNum(combat.critChanceBonus, 0, 0.6, 0),
      enemyHpMult: clampNum(combat.enemyHpMult, 0.4, 4.0, 1.0),
      enemySpeedMult: clampNum(combat.enemySpeedMult, 0.5, 2.0, 1.0),
      enemyCountMult: clampNum(combat.enemyCountMult, 0.5, 2.5, 1.0),
    },
    visual: {
      rainMood: Boolean(visual.rainMood),
      petalBoost: Boolean(visual.petalBoost),
    },
  };

  return { ok: true, mod };
}

export type ParticleKind = 'spark' | 'ink' | 'petal' | 'dust' | 'qi' | 'rain';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  rot: number;
  vrot: number;
}

const POOL_SIZE = 380;

/**
 * Zero-GC fixed-capacity ring-buffer particle pool.
 * Reuses pre-allocated objects in-place every frame.
 */
export class ParticlePool {
  readonly items: Particle[];
  private cursor = 0;

  constructor(capacity = POOL_SIZE) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      kind: 'spark',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 2,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      alpha: 1,
      rot: 0,
      vrot: 0,
    }));
  }

  clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
    this.cursor = 0;
  }

  spawn(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    alpha = 1,
    z = 0,
    vz = 0
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.alpha = alpha;
    p.rot =
      kind === 'spark'
        ? Math.atan2(vy, vx)
        : Math.random() * Math.PI * 2;
    p.vrot = kind === 'spark' ? 0 : (Math.random() - 0.5) * 6;
  }

  burstSparks(x: number, y: number, angle: number, count: number, color: string, speed = 340): void {
    for (let i = 0; i < count; i++) {
      const spread = angle + (Math.random() - 0.5) * 1.45;
      const spd = speed * (0.48 + Math.random() * 0.92);
      const vx = Math.cos(spread) * spd;
      const vy = Math.sin(spread) * spd;
      this.spawn(
        'spark',
        x,
        y,
        vx,
        vy,
        2.4 + Math.random() * 3.6,
        0.16 + Math.random() * 0.24,
        color,
        1,
        6 + Math.random() * 14,
        80 + Math.random() * 180
      );
    }
  }

  burstInk(x: number, y: number, angle: number, count: number, color = '#121817'): void {
    for (let i = 0; i < count; i++) {
      const spread = angle + (Math.random() - 0.5) * 1.9;
      const spd = 85 + Math.random() * 255;
      this.spawn(
        'ink',
        x,
        y,
        Math.cos(spread) * spd,
        Math.sin(spread) * spd,
        3.5 + Math.random() * 7.5,
        0.28 + Math.random() * 0.36,
        color,
        0.86,
        4 + Math.random() * 10,
        40 + Math.random() * 110
      );
    }
  }

  burstDust(x: number, y: number, count: number, color = '#cbbda2'): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 95;
      this.spawn(
        'dust',
        x + Math.cos(a) * 8,
        y + Math.sin(a) * 5,
        Math.cos(a) * spd,
        Math.sin(a) * spd * 0.65,
        4.5 + Math.random() * 6.5,
        0.34 + Math.random() * 0.28,
        color,
        0.48,
        2,
        22 + Math.random() * 48
      );
    }
  }

  burstDirectionalDust(
    x: number,
    y: number,
    angle: number,
    count: number,
    color = '#d5c7ab',
    speed = 135
  ): void {
    for (let i = 0; i < count; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.95;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.spawn(
        'dust',
        x + (Math.random() - 0.5) * 10,
        y + (Math.random() - 0.5) * 6,
        Math.cos(spread) * spd,
        Math.sin(spread) * spd * 0.72,
        4 + Math.random() * 5.8,
        0.26 + Math.random() * 0.24,
        color,
        0.52,
        2,
        18 + Math.random() * 46
      );
    }
  }

  burstLandingRing(x: number, y: number, count = 12, color = '#d6c8ac'): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const spd = 85 + Math.random() * 75;
      this.spawn(
        'dust',
        x + Math.cos(a) * 12,
        y + Math.sin(a) * 6,
        Math.cos(a) * spd,
        Math.sin(a) * spd * 0.56,
        5 + Math.random() * 5.5,
        0.3 + Math.random() * 0.22,
        color,
        0.56,
        1,
        16 + Math.random() * 34
      );
    }
  }

  burstWindStreaks(x: number, y: number, z: number, angle: number, count = 3, color = '#e6f2ed'): void {
    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 18;
      const oy = (Math.random() - 0.5) * 12;
      const spd = 70 + Math.random() * 95;
      this.spawn(
        'spark',
        x + ox,
        y + oy,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        1.8 + Math.random() * 1.8,
        0.16 + Math.random() * 0.14,
        color,
        0.65,
        z + Math.random() * 14,
        0
      );
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.z > 0 || p.vz !== 0) {
        p.vz -= (p.kind === 'dust' ? 140 : 620) * dt;
        p.z += p.vz * dt;
        if (p.z < 0) {
          p.z = 0;
          if (p.kind === 'spark' && Math.abs(p.vz) > 65) {
            p.vz = -p.vz * 0.35;
          } else {
            p.vz = 0;
          }
        }
      }

      if (p.kind === 'spark' || p.kind === 'ink') {
        const drag = Math.exp(-5.4 * dt);
        p.vx *= drag;
        p.vy *= drag;
        if (p.kind === 'spark') {
          p.rot = Math.atan2(p.vy, p.vx);
        }
      } else if (p.kind === 'dust' || p.kind === 'qi') {
        const drag = Math.exp(-3.6 * dt);
        p.vx *= drag;
        p.vy *= drag;
      } else if (p.kind === 'petal') {
        p.x += Math.sin(p.rot * 0.8) * 18 * dt;
      }
    }
  }
}

export type ParticleKind = 'spark' | 'ink' | 'petal' | 'dust' | 'qi' | 'rain';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  rot: number;
  vrot: number;
}

const POOL_SIZE = 320;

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
      vx: 0,
      vy: 0,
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
    alpha = 1
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.alpha = alpha;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = (Math.random() - 0.5) * 6;
  }

  burstSparks(x: number, y: number, angle: number, count: number, color: string, speed = 340): void {
    for (let i = 0; i < count; i++) {
      const spread = angle + (Math.random() - 0.5) * 1.4;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.spawn(
        'spark',
        x,
        y,
        Math.cos(spread) * spd,
        Math.sin(spread) * spd,
        2.5 + Math.random() * 3.5,
        0.18 + Math.random() * 0.24,
        color,
        1
      );
    }
  }

  burstInk(x: number, y: number, angle: number, count: number, color = '#121817'): void {
    for (let i = 0; i < count; i++) {
      const spread = angle + (Math.random() - 0.5) * 1.8;
      const spd = 90 + Math.random() * 240;
      this.spawn(
        'ink',
        x,
        y,
        Math.cos(spread) * spd,
        Math.sin(spread) * spd,
        4 + Math.random() * 7,
        0.3 + Math.random() * 0.35,
        color,
        0.85
      );
    }
  }

  burstDust(x: number, y: number, count: number, color = '#cbbda2'): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 90;
      this.spawn(
        'dust',
        x + Math.cos(a) * 8,
        y + Math.sin(a) * 8,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        5 + Math.random() * 6,
        0.35 + Math.random() * 0.28,
        color,
        0.48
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

      if (p.kind === 'spark' || p.kind === 'ink') {
        const drag = Math.exp(-5.8 * dt);
        p.vx *= drag;
        p.vy *= drag;
      } else if (p.kind === 'dust' || p.kind === 'qi') {
        const drag = Math.exp(-3.2 * dt);
        p.vx *= drag;
        p.vy *= drag;
      }
    }
  }
}

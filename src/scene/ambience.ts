import { snap } from './atlas.ts';
import { ROOM_H, ROOM_W } from './rooms.ts';

interface Mote {
  x: number;
  y: number;
  t: number;
}
interface Air {
  readonly count: number;
  readonly colours: readonly string[];
  /** Pixels per second. */
  readonly drift: readonly [number, number];
  readonly sway: number;
  readonly size: number;
  /** Fades in and out instead of falling. */
  readonly glow?: boolean;
}

/** What hangs in the air of each kind of place. Few, small and slow. */
const AIR: Record<string, Air> = {
  meadow: { count: 4, colours: ['#fdf2a6', '#fffdf0'], drift: [5, 1.5], sway: 5, size: 1 },
  forest: { count: 7, colours: ['#cfd07c', '#fdf2a6'], drift: [1.5, -0.5], sway: 6, size: 1, glow: true },
  hills: { count: 6, colours: ['#fbdc8c', '#e8a450'], drift: [3, 6], sway: 7, size: 2 },
  marsh: { count: 6, colours: ['#a8e2c0', '#cfd07c'], drift: [1, -1.5], sway: 3, size: 1, glow: true },
  snow: { count: 26, colours: ['#ffffff', '#cdeaf0'], drift: [-4, 11], sway: 4, size: 1 },
  mine: { count: 6, colours: ['#e8a450', '#f3cd4c'], drift: [0, -8], sway: 3, size: 1, glow: true },
  vault: { count: 5, colours: ['#a8e2c0'], drift: [0, -4], sway: 2, size: 1, glow: true },
  belfry: { count: 8, colours: ['#cdeaf0'], drift: [0, 5], sway: 3, size: 1 },
};

export class Ambience {
  private motes: Mote[] = [];
  private air: Air | undefined;

  enter(look: string): void {
    this.air = AIR[look];
    this.motes = Array.from({ length: this.air?.count ?? 0 }, () => ({
      x: Math.random() * ROOM_W,
      y: Math.random() * ROOM_H,
      t: Math.random() * 20,
    }));
  }

  update(dt: number): void {
    if (!this.air) return;
    const [dx, dy] = this.air.drift;
    for (const m of this.motes) {
      m.t += dt;
      m.x = (m.x + dx * dt + ROOM_W) % ROOM_W;
      m.y = (m.y + dy * dt + ROOM_H) % ROOM_H;
    }
  }

  draw(pen: CanvasRenderingContext2D): void {
    const { air } = this;
    if (!air) return;
    this.motes.forEach((m, i) => {
      if (air.glow) pen.globalAlpha = Math.max(0, Math.sin(m.t * 0.9 + i)) * 0.9;
      pen.fillStyle = air.colours[i % air.colours.length] as string;
      // Some are nearer than others.
      const size = i % 3 ? air.size / 2 : air.size;
      pen.fillRect(snap(m.x + Math.sin(m.t + i) * air.sway), snap(m.y), size, Math.min(1, size));
    });
    pen.globalAlpha = 1;
  }
}

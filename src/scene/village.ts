import { BUILDINGS } from '../game/content/village.ts';
import type { State } from '../game/state.ts';
import type { Atlas } from './atlas.ts';
import { clothOf, Figure, sprite, type Way } from './look.ts';
import { ROOM_W, type Room } from './rooms.ts';

interface Villager {
  readonly figure: Figure;
  x: number;
  y: number;
  way: Way;
  wait: number;
  step: number;
}
export type Drawable = { y: number; draw: () => void };
const LANES = [73, 121];

/** The village as it stands: what has been built, and who has come to live there. */
export class VillageView {
  private readonly folk: Villager[] = [];
  private readonly atlas: Atlas;
  private time = 0;

  constructor(atlas: Atlas) {
    this.atlas = atlas;
  }

  update(dt: number, state: State): void {
    this.time += dt;
    const built = Object.values(state.buildings).reduce((a, b) => a + b, 0);
    const wanted = Math.min(6, built ? 1 + Math.floor(built / 12) : 0);
    while (this.folk.length > wanted) this.folk.pop();
    while (this.folk.length < wanted) {
      const n = this.folk.length;
      this.folk.push({
        figure: new Figure(this.atlas, clothOf(n), clothOf(n + 3)),
        x: 40 + Math.random() * 160,
        y: LANES[n % 2] as number,
        way: 'down',
        wait: 1 + n,
        step: 0,
      });
    }
    for (const f of this.folk) {
      if (f.wait > 0) {
        f.wait -= dt;
        if (f.wait <= 0) f.way = f.x < 40 ? 'right' : f.x > ROOM_W - 40 ? 'left' : Math.random() < 0.5 ? 'left' : 'right';
        continue;
      }
      f.x += (f.way === 'left' ? -14 : 14) * dt;
      f.step += dt;
      if (f.x < 14 || f.x > ROOM_W - 14 || Math.random() < dt * 0.12) {
        f.x = Math.max(14, Math.min(ROOM_W - 14, f.x));
        f.wait = 2 + Math.random() * 6;
        f.way = 'down';
      }
    }
  }

  /** Whoever stands at a point, if anyone: they stop, look up and have something to say. */
  meet(x: number, y: number, stop: boolean): boolean {
    const someone = this.folk.find((f) => Math.hypot(f.x - x, f.y - 10 - y) < 11);
    if (someone && stop) {
      someone.wait = 5;
      someone.way = 'down';
    }
    return someone !== undefined;
  }

  drawables(pen: CanvasRenderingContext2D, room: Room, state: State): Drawable[] {
    const out: Drawable[] = [];
    BUILDINGS.forEach((b, i) => {
      const [x, y] = room.plots[i] as [number, number];
      const count = state.buildings[b.id] ?? 0;
      if (!count) return;
      out.push({ y, draw: () => this.atlas.draw(pen, sprite(b.id), x, y) });
      // A full sack by the door: this house is well supplied.
      if ((state.supply[b.id] ?? 0) > 0) out.push({ y: y + 0.5, draw: () => this.atlas.draw(pen, 'sack', x - 17, y + 2) });
    });
    for (const f of this.folk)
      out.push({ y: f.y, draw: () => f.figure.draw(pen, f.x, f.y, f.way, { frame: f.wait > 0 ? 0 : Math.floor(f.step * 6) % 4 }) });
    // Lanterns from past festivals, still afloat.
    for (let i = 0; i < Math.min(9, state.lanterns); i++) {
      const x = ((i * 29 + this.time * 1.6) % (ROOM_W + 20)) - 10;
      out.push({ y: 150, draw: () => this.atlas.draw(pen, 'lanternfloat', x, 157 + Math.round(Math.sin(this.time + i)) - (i % 2) * 3) });
    }
    return out;
  }
}

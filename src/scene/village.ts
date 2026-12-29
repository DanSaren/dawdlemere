import { BUILDINGS } from '../game/content/village.ts';
import type { State } from '../game/state.ts';
import { type Atlas, isSprite } from './atlas.ts';
import { clothOf, Figure, poseOf, sprite, type Way, type Wear } from './look.ts';
import { easeInOut } from './motion.ts';
import { ROOM_W, type Room } from './rooms.ts';
import type { Space } from './stage.ts';

interface Villager {
  readonly figure: Figure;
  x: number;
  y: number;
  way: Way;
  wait: number;
  walked: number;
  pace: number;
}
export type Drawable = { y: number; draw: () => void };
type Lie = readonly [number, number];
const LANES = [73, 121];
/** Chimneys and how far they are from the foot of the house. */
const CHIMNEYS: Readonly<Record<string, readonly [number, number]>> = { bakery: [9, -33], foundry: [10, -33] };

/** Nobody here dresses like anybody else. */
const clothes = (n: number): Wear => {
  const [a, b] = [clothOf(n), clothOf(n + 3)];
  return (
    [
      { head: ['hood', a], body: ['tunic', b], feet: ['boots', a] },
      { head: ['hat', b], body: ['robe', b] },
      { body: ['tunic', a], cloak: ['cloak', b] },
      { head: ['hood', b], body: ['robe', a] },
      { head: ['hood', a], body: ['shirt'] },
      { body: ['tunic', b], hands: ['gloves', a] },
    ] satisfies Wear[]
  )[n % 6] as Wear;
};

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
    const wanted = Math.min(3, built ? 1 + Math.floor(built / 25) : 0);
    while (this.folk.length > wanted) this.folk.pop()?.figure.leave();
    while (this.folk.length < wanted) {
      const n = this.folk.length;
      this.folk.push({
        figure: new Figure(this.atlas, clothes(n)),
        x: 40 + Math.random() * 160,
        y: LANES[n % 2] as number,
        way: 'down',
        wait: 1 + n,
        walked: 0,
        pace: 0,
      });
    }
    for (const f of this.folk) {
      if (f.wait > 0) {
        f.wait -= dt;
        f.pace = 0;
        if (f.wait <= 0) f.way = f.x < 40 ? 'right' : f.x > ROOM_W - 40 ? 'left' : Math.random() < 0.5 ? 'left' : 'right';
        continue;
      }
      // Sets off gently, like anyone with nowhere to be.
      f.pace = Math.min(1, f.pace + dt * 2.5);
      const step = 15 * easeInOut(f.pace) * dt;
      f.x += f.way === 'left' ? -step : step;
      f.walked += step;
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

  smoke(room: Room, state: State): [number, number][] {
    return BUILDINGS.flatMap((b, i) => {
      const at = CHIMNEYS[b.id];
      const [x, y] = room.plots[i] as [number, number];
      return at && state.buildings[b.id] ? [[x + at[0], y + at[1]] as [number, number]] : [];
    });
  }

  private look(f: Villager): { frame: number; flip: boolean; tall: number } {
    return {
      frame: f.wait > 0 ? 0 : 1 + (Math.floor(f.walked / 2) % 8),
      flip: f.way === 'left',
      tall: f.wait > 0 ? 1 + Math.sin(this.time * 2.2 + f.y + f.x) * 0.008 : 1,
    };
  }

  spaces(): Space[] {
    return this.folk.map((f) => [f.x - 10, f.x + 10, f.y - 26, f.y]);
  }

  /** On the ground: pegs where something could be built, and everybody's shadow. */
  ground(pen: CanvasRenderingContext2D, room: Room, state: State, lie: Lie): void {
    const next = BUILDINGS.find((b) => !state.buildings[b.id])?.id;
    BUILDINGS.forEach((b, i) => {
      const [x, y] = room.plots[i] as [number, number];
      if (!state.buildings[b.id]) {
        // One plot is pegged out: the next one. All the rest is still grass.
        if (b.id === next) this.atlas.draw(pen, 'prop-plotpegs', x, y);
      }
      // A house is as deep as it is wide: its shadow is shorter than the front is high.
      else this.atlas.cast(pen, sprite(b.id), x, y - 1, [lie[0] * 0.8, lie[1] * 0.45], { alpha: 0.34 });
    });
    for (const f of this.folk) f.figure.cast(pen, poseOf(f.way), f.x, f.y, lie, { ...this.look(f), alpha: 0.34 });
  }

  drawables(pen: CanvasRenderingContext2D, room: Room, state: State): Drawable[] {
    const out: Drawable[] = [];
    BUILDINGS.forEach((b, i) => {
      const [x, y] = room.plots[i] as [number, number];
      if (!state.buildings[b.id]) return;
      out.push({
        y,
        draw: () => {
          this.atlas.draw(pen, sprite(b.id), x, y);
          // Grass has grown up against the wall since.
          const foot = `foot-${room.look}`;
          if (isSprite(foot)) for (const dx of [-15, 15]) this.atlas.draw(pen, foot, x + dx, y + 1, { wide: 0.7 });
        },
      });
      // A full sack by the door: this house is well supplied.
      if ((state.supply[b.id] ?? 0) > 0) out.push({ y: y + 0.5, draw: () => this.atlas.draw(pen, 'sack', x - 17, y + 2) });
    });
    for (const f of this.folk) out.push({ y: f.y, draw: () => f.figure.draw(pen, poseOf(f.way), f.x, f.y, this.look(f)) });
    // Lanterns from past festivals, still afloat.
    for (let i = 0; i < Math.min(5, state.lanterns); i++) {
      const x = ((i * 52 + this.time * 1.6) % (ROOM_W + 20)) - 10;
      out.push({
        y: 150,
        draw: () =>
          this.atlas.draw(pen, 'lanternfloat', x, 157 + Math.sin(this.time + i) - (i % 2) * 3, {
            plain: true,
            turn: Math.sin(this.time * 0.9 + i) * 0.05,
          }),
      });
    }
    return out;
  }
}

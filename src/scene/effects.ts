import { short } from '../core/format.ts';
import { type Atlas, type SpriteName, snap } from './atlas.ts';
import { clamp, easeOut } from './motion.ts';

type Colour = 'white' | 'gold' | 'red' | 'green';
interface Effect {
  age: number;
  readonly life: number;
  /** `t` runs from 0 to 1. */
  readonly draw: (pen: CanvasRenderingContext2D, t: number) => void;
}

/** What is gathered or dropped, next to whoever gathers it. */
const SMALL = 0.7;

/** Short-lived things on top of the picture: numbers, sparks, thrown bombs. */
export class Effects {
  private list: Effect[] = [];
  private later: { left: number; run: () => void }[] = [];
  private lane = 0;
  private readonly atlas: Atlas;

  constructor(atlas: Atlas) {
    this.atlas = atlas;
  }

  clear(): void {
    this.list = [];
    for (const { run } of this.later.splice(0)) run();
  }

  add(life: number, draw: Effect['draw']): void {
    if (this.list.length < 70) this.list.push({ age: 0, life, draw });
  }

  after(seconds: number, run: () => void): void {
    if (seconds <= 0) run();
    else this.later.push({ left: seconds, run });
  }

  update(dt: number): void {
    for (const e of this.list) e.age += dt;
    this.list = this.list.filter((e) => e.age < e.life);
    for (const l of this.later) l.left -= dt;
    const due = this.later.filter((l) => l.left <= 0);
    if (due.length) {
      this.later = this.later.filter((l) => l.left > 0);
      for (const { run } of due) run();
    }
  }

  draw(pen: CanvasRenderingContext2D): void {
    for (const e of this.list) e.draw(pen, e.age / e.life);
  }

  number(amount: number, x: number, y: number, colour: Colour, plus = false): void {
    const text = (plus ? '+' : '') + short(Math.max(1, Math.round(amount))).replace(/[^\d.KMBT]/g, '');
    // Three lanes, taken in turn, keep quick hits readable.
    this.lane = (this.lane + 1) % 3;
    const [side, up] = [(this.lane - 1) * 13, this.lane === 1 ? 7 : 0];
    // Jumps out too large, settles, and only then drifts away.
    const big = colour === 'gold' ? 1.5 : 1;
    this.add(0.95, (pen, t) => {
      const size = big * (t < 0.1 ? 0.6 + t * 9 : 1 + 0.5 * Math.max(0, 1 - (t - 0.1) / 0.14));
      this.atlas.number(
        pen,
        text,
        x + side * (0.5 + easeOut(t) * 0.6),
        y - up - 15 * easeOut(t * 1.2),
        colour,
        t > 0.72 ? (1 - t) / 0.28 : 1,
        size,
      );
    });
  }

  /** A cloud of dust: rolls out over the ground, rises a little, and comes apart. */
  puff(x: number, y: number, size = 1): void {
    const lumps = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.7;
      return { dx: Math.cos(a), dy: Math.sin(a) * 0.5, far: 6 + Math.random() * 6, r: 3 + Math.random() * 2.4, late: Math.random() * 0.2 };
    });
    this.add(0.52, (pen, t) => {
      for (const [colour, shift] of [
        ['#8e7f78', 0.9],
        ['#dcc79c', 0],
        ['#fffbe8', -1],
      ] as const) {
        pen.fillStyle = colour;
        for (const l of lumps) {
          const u = clamp((t - l.late) / (1 - l.late));
          // Swells quickly, then wears thin from the edges.
          const r = l.r * size * (u < 0.3 ? 0.4 + u * 2.2 : 1.06 * (1 - (u - 0.3) / 0.7)) * (shift < 0 ? 0.55 : 1);
          if (r < 0.4) continue;
          const d = easeOut(u) * l.far * size;
          pen.beginPath();
          pen.arc(snap(x + l.dx * d + shift * 0.6), snap(y - 4 + l.dy * d - u * 5 * size + shift), r, 0, Math.PI * 2);
          pen.fill();
        }
      }
    });
  }

  /** Something heavy, or bright, has just come down: a jagged flash, dust thrown out sideways, a wave over the ground. */
  crash(x: number, y: number, size: number, light: string, dust: string): void {
    const spikes = Array.from({ length: 18 }, (_, i) => (i % 2 ? 0.46 : 0.8 + Math.random() * 0.45));
    this.add(0.2, (pen, t) => {
      for (const [colour, k] of [
        [light, 1],
        ['#ffffff', 0.62],
      ] as const) {
        const r = 25 * size * k * (t < 0.35 ? 0.6 + t * 1.3 : 1.05 - (t - 0.35) * 1.2);
        pen.fillStyle = colour;
        pen.beginPath();
        spikes.forEach((far, i) => {
          const a = (i / spikes.length) * Math.PI * 2 + 0.2;
          pen.lineTo(snap(x + Math.cos(a) * r * far), snap(y - 7 * size + Math.sin(a) * r * far * 0.82));
        });
        pen.fill();
      }
    });
    this.add(0.5, (pen, t) => {
      pen.strokeStyle = light;
      pen.globalAlpha = clamp((1 - t) * 1.6);
      pen.lineWidth = Math.max(0.5, 3 * (1 - t));
      pen.beginPath();
      pen.ellipse(snap(x), snap(y - 1), (8 + easeOut(t) * 34) * size, (3 + easeOut(t) * 11) * size, 0, 0, Math.PI * 2);
      pen.stroke();
      pen.lineWidth = 1;
      pen.globalAlpha = 1;
    });
    const stones = Array.from({ length: 11 }, (_, i) => ({
      way: (i % 2 ? 1 : -1) * (0.3 + Math.random()),
      up: 14 + Math.random() * 22,
      r: 0.8 + Math.random() * 1.4,
    }));
    this.add(0.62, (pen, t) => {
      for (const [i, st] of stones.entries()) {
        pen.fillStyle = i % 3 ? dust : '#4f3029';
        const high = Math.max(0, Math.sin(Math.min(1, t * 1.25) * Math.PI) * st.up);
        pen.globalAlpha = clamp((1 - t) * 4);
        pen.fillRect(snap(x + st.way * (6 + t * 30) * size), snap(y - 2 - high), st.r, st.r);
      }
      pen.globalAlpha = 1;
    });
    for (const way of [-1, 1]) this.puff(x + way * 15 * size, y + 1, 0.8 * size);
  }

  spark(x: number, y: number): void {
    const turn = Math.random() * 1.5;
    this.add(0.18, (pen, t) => {
      const size = t < 0.35 ? 0.6 + t * 2 : 1.3 * (1 - t);
      this.atlas.draw(pen, 'spark', x, y + 6 * size, { plain: true, wide: size, tall: size, turn });
    });
  }

  /** Something small that hops out, bounces once or twice, and is gone: a log, a coin. */
  pop(name: SpriteName, x: number, y: number, count = 1): void {
    const drift = (Math.random() - 0.5) * 20;
    this.add(1.15, (pen, t) => {
      const s = t * 1.15;
      // Up and down in three arcs, each lower than the last.
      const [from, long, high] = s < 0.5 ? [0, 0.5, 24] : s < 0.76 ? [0.5, 0.26, 7] : [0.76, 0.16, 2.4];
      const u = clamp((s - from) / long);
      const up = Math.sin(u * Math.PI) * high;
      const flat = s > 0.48 && s < 0.56 ? 0.2 : 0;
      const [px, py] = [x + drift * easeOut(s), y + 5 - up];
      this.atlas.draw(pen, name, px, py, { alpha: t > 0.82 ? (1 - t) / 0.18 : 1, tall: SMALL - flat, wide: SMALL + flat, plain: true });
      if (count > 1) this.atlas.number(pen, `+${count}`, px + 10, py - 10, 'gold', t > 0.82 ? (1 - t) / 0.18 : 1);
    });
  }

  /** Thrown from one place to another, turning over on the way. */
  toss(name: SpriteName, x0: number, y0: number, x1: number, y1: number, life = 0.5, count = 1): void {
    this.add(life, (pen, t) =>
      this.atlas.draw(pen, name, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 17 + 6, {
        turn: (x1 < x0 ? -1 : 1) * t * 6.3,
        wide: SMALL,
        tall: SMALL,
        plain: true,
      }),
    );
    this.after(life, () => {
      this.spark(x1, y1);
      this.pop(name, x1, y1, count);
    });
  }

  chips(x: number, y: number, colour: string, n = 5): void {
    const bits = Array.from({ length: n }, () => [(Math.random() - 0.5) * 34, -14 - Math.random() * 18] as const);
    this.add(0.4, (pen, t) => {
      pen.fillStyle = colour;
      for (const [vx, vy] of bits) pen.fillRect(snap(x + vx * t), snap(y + vy * t + 44 * t * t), 1.5, 1);
    });
  }

  ring(x: number, y: number, size: number, colour: string, life = 0.6): void {
    this.add(life, (pen, t) => {
      pen.strokeStyle = colour;
      pen.globalAlpha = 1 - t;
      pen.beginPath();
      pen.ellipse(snap(x), snap(y), 4 + size * t, (4 + size * t) * 0.7, 0, 0, Math.PI * 2);
      pen.stroke();
      pen.globalAlpha = 1;
    });
  }
}

import { short } from '../core/format.ts';
import type { Atlas, SpriteName } from './atlas.ts';

type Colour = 'white' | 'gold' | 'red' | 'green';
interface Effect {
  age: number;
  readonly life: number;
  /** `t` runs from 0 to 1. */
  readonly draw: (pen: CanvasRenderingContext2D, t: number) => void;
}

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
    if (this.list.length < 60) this.list.push({ age: 0, life, draw });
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
    this.add(0.9, (pen, t) =>
      this.atlas.number(pen, text, x + side * (0.6 + t * 0.6), y - up - 14 * Math.sqrt(t), colour, t > 0.7 ? (1 - t) / 0.3 : 1),
    );
  }

  puff(x: number, y: number): void {
    this.add(0.34, (pen, t) => this.atlas.draw(pen, 'puff', x, y + 4, { frame: Math.min(2, Math.floor(t * 3)) }));
  }

  spark(x: number, y: number): void {
    this.add(0.14, (pen) => this.atlas.draw(pen, 'spark', x, y + 6));
  }

  /** Something small that hops out and up, such as a log or a coin. */
  pop(name: SpriteName, x: number, y: number, count = 1): void {
    const drift = (Math.random() - 0.5) * 16;
    this.add(0.95, (pen, t) => {
      this.atlas.draw(pen, name, x + drift * t, y - 22 * Math.sin(Math.min(1, t * 1.3) * 1.9) + 4, { alpha: t > 0.75 ? (1 - t) * 4 : 1 });
      if (count > 1) this.atlas.number(pen, `+${count}`, x + drift * t + 11, y - 26 * Math.sin(Math.min(1, t * 1.3) * 1.9) - 4, 'gold');
    });
  }

  chips(x: number, y: number, colour: string, n = 5): void {
    const bits = Array.from({ length: n }, () => [(Math.random() - 0.5) * 34, -14 - Math.random() * 18] as const);
    this.add(0.4, (pen, t) => {
      pen.fillStyle = colour;
      for (const [vx, vy] of bits) pen.fillRect(Math.round(x + vx * t), Math.round(y + vy * t + 44 * t * t), 2, 1);
    });
  }

  ring(x: number, y: number, size: number, colour: string, life = 0.6): void {
    this.add(life, (pen, t) => {
      pen.strokeStyle = colour;
      pen.globalAlpha = 1 - t;
      pen.beginPath();
      pen.ellipse(Math.round(x), Math.round(y), 4 + size * t, (4 + size * t) * 0.7, 0, 0, Math.PI * 2);
      pen.stroke();
      pen.globalAlpha = 1;
    });
  }
}

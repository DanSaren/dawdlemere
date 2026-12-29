/** What each weapon does when it is asked for something special. */
import { type AbilityId, type Arm, isTreasure } from '../game/content/abilities.ts';
import { type Atlas, type SpriteName, snap } from './atlas.ts';
import type { Effects } from './effects.ts';
import { clamp, easeInOut, easeOut } from './motion.ts';
import type { Performer } from './performer.ts';

type Point = readonly [x: number, y: number];
type Pen = CanvasRenderingContext2D;
export interface Stand {
  readonly target: () => Point;
  readonly ground: number;
  /** For big targets, a bigger noise. */
  readonly size: number;
  /** The weapon in hand, as a picture. */
  readonly weapon: SpriteName | null;
  readonly shake: (much: number) => void;
  readonly lightning: (x: number, y: number) => void;
}
const { sin, cos, PI } = Math;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const [WHITE, ICE, SKY, GOLD, EMBER] = ['#fffdf0', '#cdeaf0', '#92c2de', '#f3cd4c', '#e8a450'];

/** The air a blade has gone through: a sickle that thins out from its tail. */
function sickle(
  pen: Pen,
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  thick: number,
  t: number,
  flat = 1,
  colours = [ICE, WHITE],
): void {
  const head = mix(from, to, easeOut(clamp(t * 2.2)));
  const tail = mix(from, to, easeInOut(clamp(t * 1.5 - 0.45)));
  if (Math.abs(head - tail) < 0.02) return;
  colours.forEach((colour, layer) => {
    const [radius, deep] = [r - layer * 0.8, thick * (layer ? 0.5 : 1) * (1 - t * 0.5)];
    pen.fillStyle = colour;
    pen.globalAlpha = (layer ? 1 : 0.75) * clamp((1 - t) * 2.4);
    pen.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = mix(tail, head, i / 14);
      pen.lineTo(x + cos(a) * radius, y + sin(a) * radius * flat);
    }
    for (let i = 14; i >= 0; i--) {
      const a = mix(tail, head, i / 14);
      const w = deep * sin((i / 14) * PI * 0.72 + 0.1);
      pen.lineTo(x + cos(a) * (radius - w), y + sin(a) * (radius - w) * flat);
    }
    pen.fill();
  });
  pen.globalAlpha = 1;
}
/** A cut straight through: thin at both ends, there for a blink. */
function slit(pen: Pen, x: number, y: number, long: number, angle: number, thick: number, t: number, colour = WHITE): void {
  const [ux, uy] = [cos(angle), sin(angle)];
  const [head, tail] = [easeOut(clamp(t * 2.6)) * 2 - 1, easeInOut(clamp(t * 1.7 - 0.6)) * 2 - 1];
  const w = thick * (1 - t * 0.6);
  const at = (u: number, v: number): Point => [x + ux * long * 0.5 * u - uy * v, y + uy * long * 0.5 * u + ux * v];
  pen.fillStyle = colour;
  pen.beginPath();
  for (const [u, v] of [
    [tail, 0],
    [(head + tail) / 2, w],
    [head, 0],
    [(head + tail) / 2, -w],
  ] as const)
    pen.lineTo(...at(u, v));
  pen.fill();
}

export class Arts {
  private readonly atlas: Atlas;
  private readonly effects: Effects;
  private readonly hero: Performer;

  constructor(atlas: Atlas, effects: Effects, hero: Performer) {
    this.atlas = atlas;
    this.effects = effects;
    this.hero = hero;
  }

  /** Shows an art. Returns the seconds until it is felt. */
  perform(id: AbilityId, arm: Arm, s: Stand): number {
    if (isTreasure(id) || id === 'shield') return 0;
    if (id === 'breath') {
      this.breathe(arm === 'staff');
      return 0;
    }
    return this[`${arm}_${id}`](s);
  }

  private get side(): 1 | -1 {
    return this.hero.way === 'left' ? -1 : 1;
  }

  private breathe(magic: boolean): void {
    const { effects, hero } = this;
    const colours = magic ? ['#c2dc6e', '#fffdf0'] : ['#cdeaf0', '#c2dc6e'];
    effects.add(0.9, (pen, t) => {
      // Air, or something greener, going round once and up.
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * PI * 2) / 3;
        const [r, up] = [15 * (1 - t * 0.45), t * 30 - i * 3];
        for (let k = 0; k < 7; k++) {
          const b = a - k * 0.17;
          pen.globalAlpha = (1 - k / 7) * clamp((1 - t) * 3);
          pen.fillStyle = colours[k % 2] as string;
          pen.fillRect(snap(hero.x + cos(b) * r), snap(hero.y - 3 - up + sin(b) * r * 0.36), k ? 1 : 2, k ? 1 : 1.5);
        }
      }
      pen.globalAlpha = 1;
    });
    for (let i = 0; i < 3; i++) effects.after(0.1 + i * 0.13, () => effects.pop('skill-vigor', hero.x + (i - 1) * 9, hero.y - 16));
  }

  // ---- Sword

  private sword_quick(): number {
    const { effects, hero } = this;
    hero.turn = 0.4;
    effects.add(0.42, (pen, t) => {
      sickle(pen, hero.x, hero.y - 7, 27, 0.4, 0.4 + this.side * PI * 2, 8, t, 0.5);
      sickle(pen, hero.x, hero.y - 11, 22, 1.4, 1.4 + this.side * PI * 2, 4, clamp(t * 1.15 - 0.1), 0.5, [SKY, ICE]);
    });
    return 0.12;
  }
  private sword_strong({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.46,
      act: (t) => (t < 0.45 ? ['slash', t < 0.12 ? 1 : 3] : ['upcut', t < 0.55 ? 1 : 3]),
      path: (t) => [side * sin(clamp(t * 1.4) * PI) * 9, 0],
    });
    for (const [wait, from, to] of [
      [0.06, -2.5, 0.75],
      [0.24, 2.5, -0.75],
    ] as const)
      effects.after(wait, () =>
        effects.add(0.26, (pen, t) => {
          const [x, y] = target();
          const mirrored = (a: number): number => (side > 0 ? a : PI - a);
          sickle(pen, x - side * 9, y, 24 * size, mirrored(from), mirrored(to), 9, t);
        }),
      );
    effects.after(0.3, () => effects.spark(...target()));
    return 0.27;
  }
  private sword_finale({ target, ground, size, shake }: Stand): number {
    const { effects, hero, side } = this;
    const far = Math.abs(target()[0] - hero.x) - 12;
    hero.stunt({
      life: 0.86,
      act: (t) => ['slash', t < 0.44 ? 1 : t < 0.52 ? 2 : t < 0.8 ? 3 : 4],
      // Up, a moment of nothing, and then straight down.
      path: (t) => {
        const over = side * far * easeInOut(t / 0.5);
        const home = 1 - easeInOut((t - 0.72) / 0.28);
        const up = t < 0.4 ? easeOut(t / 0.4) : t < 0.5 ? 1 : 1 - clamp((t - 0.5) / 0.06);
        return [over * home, -46 * up];
      },
    });
    effects.after(0.43, () =>
      effects.add(0.16, (pen, t) => {
        pen.fillStyle = WHITE;
        pen.globalAlpha = 1 - t;
        for (const dx of [-5, 0, 5]) pen.fillRect(snap(target()[0] - side * 10 + dx), snap(ground - 60), 1, 58 * (1 - t));
        pen.globalAlpha = 1;
      }),
    );
    effects.after(0.48, () => {
      effects.crash(target()[0], ground, size, GOLD, '#dcc79c');
      shake(0.35);
    });
    return 0.48;
  }

  // ---- Axe

  private axe_quick({ ground, target }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.44,
      act: (t) => ['reap', t < 0.3 ? 1 : t < 0.42 ? 2 : t < 0.8 ? 3 : 4],
      path: (t) => [side * sin(clamp(t * 1.3) * PI) * 8, 0],
    });
    effects.after(0.12, () =>
      effects.add(0.3, (pen, t) =>
        sickle(pen, hero.x + side * 6, hero.y - 3, 32, side > 0 ? 2.4 : 0.74, side > 0 ? -0.7 : 3.84, 10, t, 0.42, [EMBER, WHITE]),
      ),
    );
    effects.after(0.18, () => effects.chips(target()[0], ground - 3, '#7fb850', 8));
    return 0.18;
  }
  private axe_strong({ target, ground, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.6,
      act: (t) => ['mine', t < 0.2 ? 1 : t < 0.42 ? 2 : t < 0.5 ? 3 : t < 0.8 ? 4 : 5],
      path: (t) => [side * 5 * sin(t * PI), t < 0.42 ? -7 * sin((t / 0.42) * PI) : 0],
    });
    effects.after(0.26, () => {
      effects.add(0.3, (pen, t) => slit(pen, target()[0], target()[1], 52 * size, PI / 2, 4 * size, t));
      // Two halves of something that was not there before.
      for (const way of [-1, 1])
        effects.add(0.42, (pen, t) => {
          const [x, y] = target();
          this.atlas.draw(pen, 'log-1', x + way * (3 + t * 21), y + 6 - sin(t * PI) * 15, {
            turn: way * t * 4,
            wide: 0.6,
            tall: 0.6,
            plain: true,
            alpha: 1 - clamp(t * 3 - 2),
          });
        });
      effects.chips(target()[0], ground - 8, '#d6b07a', 9);
    });
    return 0.27;
  }
  private axe_finale({ target, ground, size, weapon, shake }: Stand): number {
    const { effects, hero, atlas, side } = this;
    hero.stunt({ life: 0.8, act: (t) => ['mine', t < 0.5 ? 2 : t < 0.58 ? 3 : t < 0.85 ? 4 : 5], path: () => [0, 0] });
    if (weapon)
      effects.add(0.8, (pen, t) => {
        // An axe as tall as a tree, and it falls like one: slowly, and then not.
        const fall = t < 0.62 ? (t / 0.62) ** 4 : 1 + sin(((t - 0.62) / 0.38) * PI * 2) * 0.02;
        const k = 3.4 * size * Math.min(1, 0.3 + t * 3);
        pen.save();
        pen.globalAlpha = Math.min(1, t * 5) * (t > 0.82 ? (1 - t) / 0.18 : 1) * 0.92;
        pen.translate(snap(target()[0] - side * 34 * size), snap(ground));
        pen.scale(side, 1);
        pen.rotate(-0.72 + fall * 1.34);
        atlas.draw(pen, weapon, 7 * k, 0, { wide: k, tall: k, plain: true });
        pen.restore();
      });
    effects.after(0.5, () => {
      effects.crash(target()[0], ground, size * 1.2, EMBER, '#7a4f37');
      shake(0.35);
    });
    return 0.5;
  }

  // ---- Hammer

  private hammer_quick({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.5,
      act: (t) => ['hammer', [1, 2, 3, 4, 2, 3, 3, 4][Math.min(7, Math.floor(t * 8))] as number],
      path: (t) => [side * 7 * sin(clamp(t * 1.2) * PI), 0],
    });
    for (const wait of [0.16, 0.34])
      effects.after(wait, () => {
        const [x, y] = target();
        effects.ring(x - side * 7 * size, y, 13 * size, GOLD, 0.26);
        effects.spark(x - side * 7 * size, y);
      });
    return 0.17;
  }
  private hammer_strong({ target, ground, size, shake }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.7,
      act: (t) => ['mine', t < 0.15 ? 1 : t < 0.42 ? 2 : t < 0.46 ? 3 : t < 0.82 ? 4 : 5],
      path: (t) => [0, t < 0.42 ? -16 * sin((t / 0.42) * PI) : 0],
    });
    const [from, to] = [hero.x + side * 14, target()[0]];
    effects.after(0.3, () => {
      shake(0.3);
      effects.ring(from, ground - 1, 26, '#dcc79c', 0.4);
      // Slabs of ground stand up one after the other, all the way over there.
      const steps = 5;
      for (let i = 0; i <= steps; i++)
        effects.after(i * 0.035, () =>
          effects.add(0.5, (pen, t) => {
            const up = t < 0.25 ? easeOut(t * 4) : 1 - easeInOut((t - 0.25) / 0.75);
            const [x, w, h] = [mix(from, to, i / steps), 3 + i * 0.5, (6 + i * 2.4) * up * size];
            const lean = side * (2 + i * 0.5) * up;
            for (const [colour, d] of [
              ['#241a24', 0.75],
              ['#65504c', 0],
              ['#b99f7e', -1.3],
            ] as const) {
              pen.fillStyle = colour;
              pen.beginPath();
              pen.moveTo(snap(x - w - d), snap(ground + 1));
              pen.lineTo(snap(x + lean + (d < 0 ? -1 : 0)), snap(ground + 1 - h - d));
              pen.lineTo(snap(x + (d < 0 ? 0 : w + d)), snap(ground + 1));
              pen.fill();
            }
          }),
        );
      effects.after(0.14, () => effects.chips(to, ground - 6, '#8d7462', 10));
    });
    return 0.45;
  }
  private hammer_finale({ target, ground, size, shake }: Stand): number {
    const { effects, hero, atlas } = this;
    hero.stunt({ life: 0.9, act: (t) => ['hammer', t < 0.5 ? 1 : 4], path: () => [0, 0] });
    const k = 1.5 * size;
    effects.add(1.05, (pen, t) => {
      const s = t * 1.05;
      const x = target()[0];
      if (s < 0.46) {
        // First only a shadow that grows. Then the reason for it.
        pen.fillStyle = `rgba(20,18,34,${0.12 + s * 0.7})`;
        pen.beginPath();
        pen.ellipse(snap(x), snap(ground), 16 * k * (s / 0.46), 4.6 * k * (s / 0.46), 0, 0, PI * 2);
        pen.fill();
      }
      const fall = clamp((s - 0.24) / 0.22) ** 2;
      const after = clamp((s - 0.46) / 0.2);
      const squash = s > 0.46 ? 0.3 * (1 - easeOut(after)) : -0.1 * fall;
      if (s > 0.24)
        atlas.draw(pen, 'anvil', x, mix(-20, ground + 2, fall) - (s > 0.46 ? sin(after * PI) * 4 : 0), {
          wide: k * (1 + squash),
          tall: k * (1 - squash),
          plain: true,
          alpha: 1 - clamp((s - 0.85) / 0.2),
        });
    });
    effects.after(0.46, () => {
      effects.crash(target()[0], ground, size, ICE, '#a5adb8');
      shake(0.45);
    });
    return 0.46;
  }

  // ---- Spear

  private spear_quick({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.46,
      act: (t) => ['thrust', t < 0.24 ? 1 : t < 0.32 ? 2 : t < 0.75 ? 3 : 4],
      path: (t) => [t < 0.24 ? -side * 5 * (t / 0.24) : side * 15 * (1 - easeInOut((t - 0.4) / 0.6)), 0],
    });
    effects.after(0.12, () => {
      effects.add(0.26, (pen, t) => {
        const y = target()[1] + 2;
        slit(pen, target()[0] + side * 12, y, 96 * size, side > 0 ? 0 : PI, 4, t, ICE);
        slit(pen, target()[0] + side * 12, y, 84 * size, side > 0 ? 0 : PI, 2, t);
      });
      effects.ring(target()[0] + side * 9, target()[1], 14 * size, ICE, 0.3);
    });
    return 0.14;
  }
  private spear_strong({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.56,
      act: (t) => ['thrust', Math.floor(t * 12) % 2 ? 3 : 1],
      path: (t) => [Math.floor(t * 12) % 2 ? side * 8 : 0, 0],
    });
    for (let i = 0; i < 6; i++)
      effects.after(0.05 + i * 0.075, () => {
        const dy = [-8, 5, -2, 9, -11, 1][i] as number;
        effects.add(0.16, (pen, t) =>
          slit(
            pen,
            target()[0] - side * 4,
            target()[1] + dy * size,
            44 * size,
            (side > 0 ? 0 : PI) + dy * 0.012,
            2.6,
            t,
            i % 2 ? WHITE : ICE,
          ),
        );
        effects.spark(target()[0] + side * 3, target()[1] + dy * size);
      });
    return 0.32;
  }
  private spear_finale({ target, ground, size, weapon, shake, lightning }: Stand): number {
    const { effects, hero, atlas, side } = this;
    const [x0, y0] = [hero.x + side * 6, hero.y - 18];
    hero.stunt({ life: 0.95, act: (t) => ['cast', t < 0.16 ? 3 : t < 0.4 ? 4 : 6], bare: (t) => t > 0.16 && t < 0.9, path: () => [0, 0] });
    if (weapon)
      effects.add(0.95, (pen, t) => {
        const s = t * 0.95;
        if (s < 0.15) return;
        // Straight up and out of sight, and it does not come back alone.
        if (s < 0.38) atlas.draw(pen, weapon, x0 + side * (s - 0.15) * 50, mix(y0, -30, (s - 0.15) / 0.23), { turn: -PI / 4, plain: true });
        else if (s > 0.5)
          atlas.draw(pen, weapon, target()[0], ground + 1 - (s < 0.56 ? (0.56 - s) * 900 : 0), {
            turn: (PI * 3) / 4,
            plain: true,
            alpha: clamp((0.95 - s) * 6),
          });
      });
    effects.after(0.52, () => {
      const [x, y] = target();
      lightning(x, y);
      effects.after(0.05, () => lightning(x, y));
      effects.after(0.1, () => lightning(x, y));
      effects.crash(x, ground, size, '#fdf2a6', '#dcc79c');
      shake(0.4);
    });
    return 0.53;
  }

  // ---- Dagger

  private dagger_quick({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    hero.stunt({
      life: 0.4,
      act: (t) => [Math.floor(t * 8) % 2 ? 'slash' : 'thrust', 3],
      path: (t) => [side * 9 * sin(clamp(t * 1.2) * PI), 0],
    });
    for (let i = 0; i < 4; i++)
      effects.after(i * 0.065, () => {
        const [dx, dy, a] = (
          [
            [-4, -5, 0.9],
            [4, 1, -0.8],
            [-2, 5, 0.5],
            [3, -3, -1.2],
          ] as const
        )[i] as readonly [number, number, number];
        effects.add(0.2, (pen, t) =>
          slit(pen, target()[0] + dx * size, target()[1] + dy * size, 24 * size, a, 2.2, t, i % 2 ? '#f7ac7c' : WHITE),
        );
      });
    return 0.2;
  }
  private dagger_strong({ target, size }: Stand): number {
    const { effects, hero, side } = this;
    const over = Math.abs(target()[0] - hero.x) + 17 * size;
    effects.puff(hero.x, hero.y);
    hero.stunt({
      life: 0.78,
      hidden: (t) => t < 0.24 || (t > 0.72 && t < 0.86),
      act: (t) => ['thrust', t < 0.34 ? 1 : t < 0.6 ? 3 : 4],
      path: (t) => [t < 0.86 ? side * over : 0, 0],
      turned: (t) => t < 0.86,
    });
    effects.after(0.18, () => effects.puff(hero.x + side * over, hero.y));
    effects.after(0.27, () => {
      effects.add(0.24, (pen, t) => slit(pen, target()[0], target()[1], 46 * size, side > 0 ? PI : 0, 4, t));
      effects.ring(...target(), 16 * size, GOLD, 0.3);
    });
    effects.after(0.57, () => effects.puff(hero.x + side * over, hero.y));
    effects.after(0.66, () => effects.puff(hero.x, hero.y));
    return 0.28;
  }
  private dagger_finale({ target, size, shake }: Stand): number {
    const { effects, hero, side } = this;
    effects.puff(hero.x, hero.y);
    hero.stunt({ life: 0.92, hidden: (t) => t > 0.04 && t < 0.72, act: (t) => ['slash', t < 0.86 ? 3 : 4], path: () => [side * 4, 0] });
    for (let i = 0; i < 14; i++)
      effects.after(0.08 + i * 0.032, () => {
        const a = i * 2.4;
        effects.add(0.17, (pen, t) =>
          slit(
            pen,
            target()[0] + cos(a) * 5 * size,
            target()[1] + sin(a) * 6 * size,
            (34 + (i % 3) * 9) * size,
            a * 1.7,
            2.2,
            t,
            i % 4 ? WHITE : '#e26850',
          ),
        );
      });
    effects.after(0.58, () => {
      effects.add(0.22, (pen, t) => {
        slit(pen, ...target(), 76 * size, -0.6, 6 * size, t);
        slit(pen, ...target(), 76 * size, PI + 0.6, 6 * size, t);
      });
      effects.ring(...target(), 30 * size, '#e26850', 0.4);
      shake(0.25);
    });
    return 0.6;
  }

  // ---- Staff

  private staff_quick({ target }: Stand): number {
    const { effects, hero } = this;
    const reach = Math.max(40, Math.abs(target()[0] - hero.x) + 22);
    hero.stunt({ life: 0.55, act: (t) => ['cast', t < 0.2 ? 3 : t < 0.55 ? 0 : 1], path: () => [0, 0] });
    effects.after(0.08, () =>
      effects.add(0.5, (pen, t) => {
        const r = easeOut(t) * reach;
        for (const [colour, width, back] of [
          [EMBER, 5, 0],
          [GOLD, 3, 0.5],
          [WHITE, 1, 1],
        ] as const) {
          pen.strokeStyle = colour;
          pen.lineWidth = Math.max(0.5, width * (1 - t));
          pen.globalAlpha = clamp((1 - t) * 1.8);
          pen.beginPath();
          pen.ellipse(snap(hero.x), snap(hero.y - 3), Math.max(1, r - back), Math.max(1, (r - back) * 0.42), 0, 0, PI * 2);
          pen.stroke();
        }
        // Tongues of light stand on the ring.
        pen.fillStyle = '#fdf2a6';
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI * 2 + t * 2;
          const h = (7 + (i % 3) * 3) * (1 - t);
          pen.fillRect(snap(hero.x + cos(a) * r), snap(hero.y - 3 + sin(a) * r * 0.42 - h), 1, h);
        }
        pen.globalAlpha = 1;
        pen.lineWidth = 1;
      }),
    );
    return 0.16;
  }
  private staff_strong({ target, size }: Stand): number {
    const { effects, hero, atlas } = this;
    const [x0, y0] = hero.release();
    // One flame and two sparks that chase each other round it.
    effects.add(0.4, (pen, t) => {
      const [x1, y1] = target();
      const at = (u: number): Point => [mix(x0, x1, u), mix(y0, y1, u) - sin(u * PI) * 8];
      for (let i = 5; i > 0; i--) {
        const u = t - i * 0.05;
        if (u < 0) continue;
        const [x, y] = at(u);
        pen.fillStyle = i % 2 ? GOLD : '#c0622f';
        pen.globalAlpha = 1 - i / 6;
        pen.fillRect(snap(x - 1), snap(y - 1 + sin(u * 40 + i) * 2), 2.5 - i * 0.3, 2.5 - i * 0.3);
      }
      pen.globalAlpha = 1;
      const [x, y] = at(t);
      atlas.draw(pen, 'spell-ember', x, y + 8, { plain: true, tall: 1 + sin(t * 30) * 0.1 });
      for (const w of [0, PI]) {
        pen.fillStyle = '#fdf2a6';
        pen.fillRect(snap(x + cos(t * 22 + w) * 9), snap(y + sin(t * 22 + w) * 5), 1.5, 1.5);
      }
    });
    effects.after(0.4, () =>
      effects.add(0.5, (pen, t) =>
        atlas.draw(pen, 'burst-6', target()[0], target()[1] + 20 * size * 0.8, {
          frame: Math.min(5, Math.floor(t * 6)),
          wide: size * 0.8,
          tall: size * 0.8,
          plain: true,
        }),
      ),
    );
    return 0.4;
  }
  private staff_finale({ target, ground, size, shake }: Stand): number {
    const { effects, hero, atlas, side } = this;
    hero.stunt({ life: 0.8, act: (t) => ['cast', t < 0.5 ? 3 : t < 0.8 ? 4 : 6], path: () => [0, 0] });
    // Two small ones first, to see where it lies, and then the one that was meant.
    for (const [wait, dx, k] of [
      [0, 16, 0.6],
      [0.12, -14, 0.7],
      [0.26, 0, 1.6 * size],
    ] as const)
      effects.after(wait, () => {
        const fall = 0.3;
        effects.add(fall, (pen, t) => {
          const [x1, y1] = [target()[0] + dx * size, dx ? ground : target()[1] + 6];
          const at = (u: number): Point => [x1 - side * 84 * (1 - u), y1 - 118 * (1 - u)];
          for (let i = 9; i > 0; i--) {
            const [x, y] = at(Math.max(0, t - i * 0.045));
            pen.fillStyle = ['#8d83da', '#fdf2a6', '#e4b8e8'][i % 3] as string;
            pen.globalAlpha = (1 - i / 10) * 0.9;
            const w = (1 - i / 11) * 7 * k;
            pen.fillRect(snap(x - w / 2), snap(y - w / 2), w, w);
          }
          pen.globalAlpha = 1;
          const [x, y] = at(t);
          atlas.draw(pen, 'spell-star', x, y + 8 * k, { wide: k, tall: k, turn: t * 5, plain: true });
        });
        effects.after(fall, () => {
          const x = target()[0] + dx * size;
          if (dx) {
            effects.ring(x, ground - 2, 14, '#fdf2a6', 0.3);
            effects.chips(x, ground - 2, '#fdf2a6', 5);
            return;
          }
          effects.crash(x, ground, size * 1.1, '#fdf2a6', '#e4b8e8');
          effects.add(0.5, (pen, t) =>
            atlas.draw(pen, 'burst-10', x, target()[1] + 20 * size, {
              frame: Math.min(5, Math.floor(t * 6)),
              wide: size,
              tall: size,
              plain: true,
            }),
          );
          shake(0.4);
        });
      });
    return 0.56;
  }
}

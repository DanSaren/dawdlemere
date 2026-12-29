/** How spells travel: from the end of the staff to whoever has it coming. */
import { type Atlas, type SpriteName, snap } from './atlas.ts';
import type { Effects } from './effects.ts';
import { clamp, easeInOut, easeOut } from './motion.ts';

type Point = readonly [x: number, y: number];
export interface Cast {
  /** The end of the staff, the middle of the target wherever it is by now, and the ground under it. */
  readonly from: Point;
  readonly to: () => Point;
  readonly ground: number;
  /** For big targets, a bigger noise. */
  readonly size: number;
}
/** What gathers around the staff before a spell, light and dark. The spark comes first. */
export const GLOWS: readonly (readonly [light: string, dark: string])[] = [
  ['#fdf2a6', '#d29b2d'],
  ['#f0a0a8', '#4a8a45'],
  ['#b3e5f0', '#3f74c0'],
  ['#e4b8e8', '#7a4aa5'],
  ['#cfd07c', '#65504c'],
  ['#ece4d8', '#8c8288'],
  ['#f8d36f', '#c0622f'],
  ['#a8e2c0', '#2f8585'],
  ['#b3e5f0', '#2c4690'],
  ['#ffffff', '#92c2de'],
  ['#fbf4ff', '#a090ca'],
];
const { sin, PI } = Math;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export class Spells {
  private readonly atlas: Atlas;
  private readonly effects: Effects;
  /** How far the target has moved since the spell was let go. */
  private follow: () => Point = () => [0, 0];

  constructor(atlas: Atlas, effects: Effects) {
    this.atlas = atlas;
    this.effects = effects;
  }

  /** Lets go of a spell. Returns the seconds until it lands. */
  cast(spell: number, c: Cast): number {
    const n = spell + 1;
    const [x, y] = c.to();
    this.follow = () => {
      const [u, v] = c.to();
      return [u - x, v - y];
    };
    const time = this.fly(n, c);
    this.effects.after(time, () => this.land(n, c));
    return time;
  }

  private land(n: number, { to, ground, size }: Cast): void {
    const [x, y] = to();
    // Whatever splashes does it on the ground, the rest where it hits.
    const low = n === 2 || n === 7;
    const life = n === 5 || n === 6 || n === 10 ? 0.6 : 0.46;
    this.effects.add(life, (pen, t) =>
      this.atlas.draw(pen, `burst-${n}` as SpriteName, x, low ? ground + 9 * size : y + 20 * size, {
        frame: Math.min(5, Math.floor(t * 6)),
        plain: true,
        wide: size,
        tall: size,
      }),
    );
  }

  /** One thing on its way. `way` gives its place for every moment; it leaves a trail behind. */
  private bolt(
    n: number,
    life: number,
    way: (t: number) => Point,
    look: { size?: (t: number) => number; aim?: boolean; flip?: boolean; trail?: number } = {},
  ): void {
    const { size = () => 1, aim = true, trail = 5 } = look;
    const [light, dark] = GLOWS[n] as (typeof GLOWS)[number];
    const { follow } = this;
    const path = (t: number): Point => {
      const [x, y] = way(t);
      const [dx, dy] = follow();
      return [x + dx * t, y + dy * t];
    };
    this.effects.add(life, (pen, t) => {
      const [x, y] = path(t);
      const [px, py] = path(Math.max(0, t - 0.06));
      const left = x < px || (t === 0 && path(0.1)[0] < x) || look.flip === true;
      for (let i = trail; i > 0; i--) {
        const back = t - i * 0.055;
        if (back < 0) continue;
        const [bx, by] = path(back);
        const s = (1 - i / (trail + 1)) * 2.4 * size(back);
        pen.fillStyle = i % 2 ? light : dark;
        pen.globalAlpha = 0.8 * (1 - i / (trail + 1));
        pen.fillRect(snap(bx - s / 2 + sin(i * 9 + t * 20) * 1.4), snap(by - s / 2 + sin(i * 5 + t * 26) * 1.6), snap(s), snap(s));
      }
      pen.globalAlpha = 1;
      const angle = aim && (x !== px || y !== py) ? Math.atan2(y - py, Math.abs(x - px)) : 0;
      const k = size(t);
      this.atlas.draw(pen, `bolt-${n}` as SpriteName, x, y + 10 * k, {
        frame: Math.floor(t * life * 16) % 4,
        flip: left,
        turn: left ? -angle : angle,
        wide: k,
        tall: k,
        plain: true,
      });
    });
  }

  private fly(n: number, { from: [x0, y0], to, ground, size }: Cast): number {
    const [x1, y1] = to();
    const line = (t: number): Point => [mix(x0, x1, t), mix(y0, y1, t)];
    const { effects } = this;
    const way = Math.sign(x1 - x0) || 1;
    const far = Math.abs(x1 - x0);
    // Up close there is no room for a high arc.
    const arc = clamp(far / 60, 0.25, 1);
    switch (n) {
      case 1:
        // Three seeds, each a little later and on a path of its own.
        for (let i = 0; i < 3; i++)
          effects.after(i * 0.06, () =>
            this.bolt(1, 0.3, (t) => [mix(x0, x1, t), mix(y0, y1, t) + sin(t * PI) * (i - 1) * 13 * arc], { size: () => 0.75, trail: 3 }),
          );
        return 0.36;
      case 2: {
        // Three hops, and a ring wherever it touches.
        const life = 0.46;
        const low = ground - 3;
        for (const t of [0.34, 0.67]) effects.after(life * t, () => effects.ring(mix(x0, x1, t), low + 2, 6, '#b3e5f0', 0.4));
        this.bolt(
          2,
          life,
          (t) => {
            const hop = (t * 3) % 1;
            const base = t < 1 / 3 ? mix(y0, low, hop) : t < 2 / 3 ? low : mix(low, y1, hop);
            return [mix(x0, x1, t), base - sin(hop * PI) * (t < 1 / 3 ? 4 : 9) * arc];
          },
          { aim: false, trail: 4 },
        );
        return life;
      }
      case 3:
        for (let i = 0; i < 4; i++)
          effects.after(i * 0.035, () =>
            this.bolt(
              3,
              0.46,
              (t) => [
                mix(x0, x1, easeInOut(t)) + sin(t * 9 + i * 2) * 3 * (1 - t),
                mix(y0, y1, t) + sin(t * PI) * (i - 1.5) * 13 * arc + sin(t * 15 + i) * 3 * (1 - t),
              ],
              { size: () => 0.62 + (i % 2) * 0.16, aim: false, trail: 2 },
            ),
          );
        return 0.54;
      case 4: {
        // The ground opens on the way there, and closes again behind it.
        const steps = Math.max(3, Math.round(far / 13));
        for (let i = 1; i <= steps; i++) {
          const last = i === steps;
          const x = mix(x0, x1, i / steps);
          const y = ground + 2 + (i % 2 ? 1.5 : -1.5);
          effects.after((i / steps) * 0.34, () => {
            if (i % 2 || last) effects.chips(x, y - 2, '#7a4f37', 3);
            for (const dx of last ? [-9 * size, 9 * size, 0] : [0])
              this.sprout(x + dx, y + (dx ? 0 : 2), last ? 1.15 * size : 0.5 + (i / steps) * 0.35, last ? 0.75 : 0.36, way * (dx || 1) < 0);
          });
        }
        return 0.38;
      }
      case 5:
        // Not one thing but a whole breath of it.
        for (let i = 0; i < 6; i++)
          effects.after(i * 0.045, () =>
            this.bolt(5, 0.3, (t) => [mix(x0, x1, t), mix(y0, y1, t) + sin(i * 2.4) * 7 * t], {
              size: (t) => 0.4 + t * 0.6,
              aim: false,
              trail: 0,
            }),
          );
        return 0.32;
      case 6:
        this.bolt(6, 0.42, (t) => [mix(x0, x1, t * t * 0.4 + t * 0.6), mix(y0, y1, t) - sin(t * PI) * 15 * arc], {
          size: (t) => 0.7 + t * 0.4,
          trail: 8,
        });
        return 0.42;
      case 7:
        // Rises out of nothing and rolls along the ground.
        this.bolt(7, 0.5, (t) => [mix(x0, x1, easeInOut(t)), ground - 8 * (0.5 + t * 0.8) * size], {
          size: (t) => (0.5 + easeOut(t) * 0.8) * size,
          aim: false,
          trail: 0,
        });
        for (let i = 1; i < 5; i++)
          effects.after(i * 0.09, () => effects.chips(mix(x0, x1, easeInOut(i * 0.18)), ground - 4, '#cdeaf0', 4));
        return 0.5;
      case 8: {
        // The lamp drifts over; the light goes the rest of the way by itself.
        const stop = 0.62;
        this.bolt(8, 0.46, (t) => [mix(x0, x1 - way * 16, easeOut(t)), mix(y0, y1 - 14, easeOut(t)) + sin(t * 9) * 2], {
          aim: false,
          trail: 4,
        });
        effects.after(0.46 * stop, () =>
          effects.add(0.46 * (1 - stop) + 0.12, (pen, t) => {
            for (let k = 0; k < 3; k++) {
              let [x, y] = [x1 - way * 16, y1 - 14];
              const [tx, ty] = [x1 + (k - 1) * 8, y1 + (k - 1) * 7];
              pen.beginPath();
              pen.moveTo(snap(x), snap(y));
              for (let i = 1; i <= 5; i++) {
                const wild = i < 5 ? sin(i * 12.7 + k * 5 + Math.floor(t * 6) * 3) * 5 : 0;
                [x, y] = [mix(x, tx, i / 5) + wild, mix(y, ty, i / 5) - wild * 0.7];
                pen.lineTo(snap(x), snap(y));
              }
              pen.lineWidth = 2;
              pen.strokeStyle = '#62aee0';
              pen.stroke();
              pen.lineWidth = 1;
              pen.strokeStyle = '#ffffff';
              pen.stroke();
            }
          }),
        );
        return 0.46;
      }
      case 9:
        // They hang in the air for a moment, all three of them, and then they do not.
        for (let i = 0; i < 3; i++) {
          const [sx, sy] = [x0 - way * 12 + way * i * 7, y0 - 12 + Math.abs(i - 1) * 4];
          const wait = 0.5 - i * 0.08;
          this.bolt(
            9,
            0.44 + i * 0.05,
            (t) => {
              const u = clamp((t - wait) / (1 - wait));
              return u === 0
                ? [sx + way * t * 0.5, sy - sin(clamp(t / wait) * PI) * 2]
                : [mix(sx, x1, u * u), mix(sy, y1 + (i - 1) * 4, u * u)];
            },
            { size: (t) => Math.min(1, 0.3 + t * 3) * 0.85, flip: way < 0, trail: 4 },
          );
        }
        return 0.52;
      case 10: {
        // Appears overhead, swings once, and comes down.
        const k = 1.5 * size;
        const high = y1 - 34 * size;
        this.bolt(
          10,
          0.58,
          (t) => [x1 + sin(t * 11) * 4 * (1 - t), t < 0.68 ? high - (1 - easeOut(t * 2.4)) * 10 : mix(high, y1, ((t - 0.68) / 0.32) ** 2)],
          { size: (t) => k * Math.min(1, 0.2 + t * 3), aim: false, trail: 0 },
        );
        effects.after(0.14, () => effects.ring(x1, high, 26, '#cfc4ea', 0.5));
        effects.after(0.58, () => effects.ring(x1, ground - 2, 44, '#fbf4ff', 0.6));
        return 0.58;
      }
      default:
        this.bolt(0, 0.26, line, { size: () => 0.8, trail: 3 });
        return 0.26;
    }
  }

  /** A root: up fast, a moment to look around, and back where it came from. */
  private sprout(x: number, y: number, size: number, life: number, flip: boolean): void {
    this.effects.add(life, (pen, t) => {
      const up = t < 0.25 ? t / 0.25 : t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      this.atlas.draw(pen, 'bolt-4', x, y, {
        frame: Math.min(3, Math.floor(up * 3.99)),
        flip,
        wide: size,
        tall: size,
        sway: (h) => sin(t * 14) * h * h * 1.4,
      });
    });
  }
}

import { CLEAR, type Colour, INK, isSign, mix, placeOf, type Ramp, toneAt } from './palette.ts';

type Point = readonly [number, number];

/** Pixels to a unit. Everything is drawn in units, so the same drawing gives a fine picture or a small sign. */
export const FINE = 2;

/** Light falls from the upper left, everywhere. */
const LIGHT = (() => {
  const v = [-0.5, -0.72, 0.52] as const;
  const n = Math.hypot(...v);
  return v.map((c) => c / n) as [number, number, number];
})();

const plainTone = (light: number, ramp: Ramp): Colour =>
  light < 0.12 ? ramp[1] : light < 0.7 ? ramp[2] : light < 0.93 ? ramp[3] : ramp[4];
/** Follows a line through points. */
const along = (points: readonly Point[], x: number): number => {
  for (let i = 1; i < points.length; i++) {
    const [bx, by] = points[i] as Point;
    const [ax, ay] = points[i - 1] as Point;
    if (x <= bx) return ay + ((by - ay) * Math.max(0, x - ax)) / (bx - ax);
  }
  return (points.at(-1) as Point)[1];
};
const ROUND: readonly Point[] = [
  [-0.45, 0.8],
  [0.1, 1.2],
  [0.42, 1.95],
  [0.72, 2.6],
  [0.92, 3.4],
  [1, 4],
];
const SLOPE: readonly Point[] = [
  [0, 3.4],
  [0.3, 2.7],
  [0.6, 1.9],
  [1, 0.9],
];

/**
 * Things out in the world wear a thin, coloured line that gives way towards
 * the light, so that they belong to the ground they stand on. Signs for the
 * page keep a strong dark one. The flag is set while a sprite is being drawn.
 */
let outdoors = false;

/** A small picture and the few brushes everything in the game is drawn with. */
export class Surface {
  /** Size in units. */
  readonly w: number;
  readonly h: number;
  /** Pixels to a unit, and size in pixels. */
  readonly k: number;
  readonly pw: number;
  readonly ph: number;
  readonly data: Uint32Array;
  /** What has been lit already, as part of something else. */
  private readonly lit: Uint8Array;
  private readonly soft: boolean;
  /** Draws the same thing again with another number of pixels to a unit. */
  again?: (k: number) => Surface;

  constructor(w: number, h: number, k = FINE) {
    this.w = w;
    this.h = h;
    this.k = k;
    this.pw = Math.round(w * k);
    this.ph = Math.round(h * k);
    this.data = new Uint32Array(this.pw * this.ph);
    this.lit = new Uint8Array(this.pw * this.ph);
    this.soft = outdoors;
  }

  // ---- Pixels

  at(px: number, py: number): Colour {
    return px < 0 || py < 0 || px >= this.pw || py >= this.ph ? CLEAR : (this.data[py * this.pw + px] as number);
  }
  dot(px: number, py: number, colour: Colour): this {
    if (px < 0 || py < 0 || px >= this.pw || py >= this.ph) return this;
    const i = py * this.pw + px;
    const a = colour & 255;
    const under = this.data[i] as number;
    this.data[i] = a === 255 || (under & 255) === 0 ? colour : mix(under, (colour | 255) >>> 0, a / 255);
    this.lit[i] = 0;
    return this;
  }
  /** Asks for every pixel, by its place in the picture. */
  dots(paint: (px: number, py: number) => Colour | undefined): this {
    for (let y = 0; y < this.ph; y++)
      for (let x = 0; x < this.pw; x++) {
        const c = paint(x, y);
        if (c) this.dot(x, y, c);
      }
    return this;
  }

  // ---- Brushes, all in units

  private toPixel(v: number): number {
    return Math.round((v + 0.5) * this.k - 0.5);
  }
  get(x: number, y: number): Colour {
    return this.at(this.toPixel(x), this.toPixel(y));
  }

  /** One unit, whole. */
  set(x: number, y: number, colour: Colour): this {
    return this.rect(Math.round(x), Math.round(y), 1, 1, colour);
  }

  /** Fills every pixel for which `paint` returns a colour. It is asked in units: whole numbers are the middle of a unit. */
  fill(paint: (x: number, y: number) => Colour | undefined): this {
    const { k } = this;
    return this.dots((px, py) => paint((px + 0.5) / k - 0.5, (py + 0.5) / k - 0.5));
  }

  rect(x: number, y: number, w: number, h: number, colour: Colour): this {
    const { k } = this;
    const [x0, y0, x1, y1] = [Math.round(x * k), Math.round(y * k), Math.round((x + w) * k), Math.round((y + h) * k)];
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.dot(i, j, colour);
    return this;
  }
  /** Takes away whatever is there. */
  clear(x: number, y: number, w: number, h: number): this {
    const { k } = this;
    for (let j = Math.max(0, Math.round(y * k)); j < Math.min(this.ph, (y + h) * k); j++)
      for (let i = Math.max(0, Math.round(x * k)); i < Math.min(this.pw, (x + w) * k); i++) this.data[j * this.pw + i] = CLEAR;
    return this;
  }

  erase(where: (x: number, y: number) => boolean): this {
    for (let i = 0; i < this.data.length; i++)
      if (where(((i % this.pw) + 0.5) / this.k - 0.5, (Math.floor(i / this.pw) + 0.5) / this.k - 0.5)) this.data[i] = CLEAR;
    return this;
  }

  /** A box lit from above: highlight on top, shadow below and on the right. */
  box(x: number, y: number, w: number, h: number, ramp: Ramp): this {
    this.rect(x, y, w, h, ramp[2]);
    this.rect(x, y, w, 1, ramp[3]);
    this.rect(x, y, 1, h, ramp[3]);
    this.rect(x + w - 1, y + 1, 1, h - 1, ramp[1]);
    this.rect(x, y + h - 1, w, 1, ramp[1]);
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, colour: Colour, width = 1): this {
    const { k } = this;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * k));
    if (k === 1) {
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(x0 + ((x1 - x0) * i) / steps);
        const y = Math.round(y0 + ((y1 - y0) * i) / steps);
        for (let a = 0; a < width; a++) for (let b = 0; b < width; b++) this.dot(x + a, y + b, colour);
      }
      return this;
    }
    // A brush with its corners off: straight lines stay square, slanted ones run smoothly.
    const size = width * k;
    const straight = x0 === x1 || y0 === y1;
    for (let i = 0; i <= steps; i++) {
      const x = Math.round((x0 + ((x1 - x0) * i) / steps) * k);
      const y = Math.round((y0 + ((y1 - y0) * i) / steps) * k);
      for (let b = 0; b < size; b++)
        for (let a = 0; a < size; a++) {
          const corner = Math.min(a, size - 1 - a) + Math.min(b, size - 1 - b) < (size > 3 ? 1 : 0);
          if (straight || !corner) this.dot(x + a, y + b, colour);
        }
    }
    return this;
  }

  /** A ball, egg or dome, turning from light to shade. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, shift = 0): this {
    const { k } = this;
    return this.dots((px, py) => {
      const dx = ((px + 0.5) / k - cx) / rx;
      const dy = ((py + 0.5) / k - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) return undefined;
      const light = dx * LIGHT[0] + dy * LIGHT[1] + Math.sqrt(1 - d) * LIGHT[2] + shift;
      return k === 1 ? plainTone(light, ramp) : toneAt(ramp, along(ROUND, light));
    });
  }

  /** A polygon in one colour, or shaded from its upper left to its lower right. */
  poly(points: readonly Point[], paint: Colour | Ramp): this {
    const { k } = this;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return this.dots((x, y) => {
      const px = (x + 0.5) / k;
      const py = (y + 0.5) / k;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i] as Point;
        const [bx, by] = points[j] as Point;
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      if (!inside) return undefined;
      if (typeof paint === 'number') return paint;
      const t = ((px - x0) / Math.max(1, x1 - x0) + (py - y0) / Math.max(1, y1 - y0)) / 2;
      return k === 1 ? (t < 0.28 ? paint[3] : t < 0.62 ? paint[2] : paint[1]) : toneAt(paint, along(SLOPE, t));
    });
  }

  /** Stamps rows of characters; characters missing from the legend stay clear. On a fine picture, stairs become curves. */
  grid(x: number, y: number, rows: string, legend: Record<string, Colour>): this {
    const lines = rows.replace(/^\n|\n\s*$/g, '').split('\n');
    const small = new Surface(Math.max(...lines.map((l) => l.length)), lines.length, 1);
    lines.forEach((row, j) => {
      [...row].forEach((c, i) => {
        const colour = legend[c];
        if (colour) small.dot(i, j, colour);
      });
    });
    return this.stamp(small.finer(this.k), x, y);
  }

  /** The same picture with more pixels, corners kept round. Knows how to double and to triple. */
  finer(k: number): Surface {
    if (k === this.k) return this;
    const out = new Surface(this.w, this.h, k);
    for (let y = 0; y < this.ph; y++)
      for (let x = 0; x < this.pw; x++) {
        const e = this.at(x, y);
        const [up, left, right, down] = [this.at(x, y - 1), this.at(x - 1, y), this.at(x + 1, y), this.at(x, y + 1)];
        const corner = (a: Colour, b: Colour, c: Colour, d: Colour): Colour => (a === b && a !== c && b !== d ? a : e);
        const corners = [
          corner(left, up, down, right),
          corner(up, right, left, down),
          corner(left, down, up, right),
          corner(down, right, left, up),
        ];
        for (let j = 0; j < k; j++)
          for (let i = 0; i < k; i++) {
            const edge = (i === 0 || i === k - 1) && (j === 0 || j === k - 1);
            const c = edge ? (corners[(j ? 2 : 0) + (i ? 1 : 0)] as Colour) : e;
            out.data[(y * k + j) * out.pw + x * k + i] = c;
          }
      }
    return out;
  }

  /** Makes a material lighter and darker from point to point. Only fine pictures have room for that. */
  shade(ramps: Ramp | readonly Ramp[], change: (x: number, y: number) => number): this {
    if (this.k === 1) return this;
    const some = (Array.isArray(ramps[0]) ? ramps : [ramps]) as readonly Ramp[];
    this.data.forEach((c, i) => {
      if ((c & 255) !== 255 || isSign(c)) return;
      const [ramp, at] = placeOf(c);
      if (at < 0.75 || !some.includes(ramp)) return;
      const by = change(((i % this.pw) + 0.5) / this.k - 0.5, (Math.floor(i / this.pw) + 0.5) / this.k - 0.5);
      if (by) this.data[i] = toneAt(ramp, Math.max(0.5, Math.min(4, at + by)));
    });
    return this;
  }
  /** Small things that a coarse picture has no pixels for. */
  detail(draw: (s: this) => void): this {
    if (this.k > 1) draw(this);
    return this;
  }

  // ---- Light and outline

  /**
   * Models what was drawn flat. Within each ramp, hard steps get a tone in
   * between, and the edge towards the light is raised while the far one falls
   * away. Colours never leave their ramp, so nothing turns grey or muddy.
   */
  relief(strength = 1): this {
    const { k, pw, ph, data, lit } = this;
    if (k === 1) return this;
    const n = pw * ph;
    const depth = new Float32Array(n);
    const far = 6 * k;
    const near = (i: number, x: number, y: number, dx: number, dy: number, step: number): void => {
      const [u, v] = [x + dx, y + dy];
      const there = u < 0 || v < 0 || u >= pw || v >= ph ? 0 : (depth[v * pw + u] as number);
      depth[i] = Math.min(depth[i] as number, there + step);
    };
    for (let i = 0; i < n; i++) depth[i] = ((data[i] as number) & 255) === 255 ? far : 0;
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const i = y * pw + x;
        if (depth[i])
          for (const [dx, dy, d] of [
            [-1, 0, 1],
            [0, -1, 1],
            [-1, -1, 1.4],
            [1, -1, 1.4],
          ] as const)
            near(i, x, y, dx, dy, d);
      }
    let deepest = 0;
    for (let y = ph - 1; y >= 0; y--)
      for (let x = pw - 1; x >= 0; x--) {
        const i = y * pw + x;
        if (depth[i])
          for (const [dx, dy, d] of [
            [1, 0, 1],
            [0, 1, 1],
            [1, 1, 1.4],
            [-1, 1, 1.4],
          ] as const)
            near(i, x, y, dx, dy, d);
        deepest = Math.max(deepest, depth[i] as number);
      }
    // The edge is rounded over a few pixels, less on thin things.
    const round = Math.max(1.5, Math.min(2.6 * k, deepest * 0.7));
    const height = (x: number, y: number): number => {
      if (x < 0 || y < 0 || x >= pw || y >= ph) return 0;
      const t = Math.min(1, (depth[y * pw + x] as number) / round);
      return Math.sqrt(1 - (1 - t) ** 2) * round;
    };
    const places = Array.from(data, (c) => ((c & 255) === 255 && !isSign(c) ? placeOf(c) : null));
    const before = data.slice();
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const i = y * pw + x;
        const here = places[i];
        if (!here || lit[i]) continue;
        const [ramp, at] = here;
        if (at < 0.75) continue;
        let [sum, weight] = [0, 0];
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const [u, v] = [x + dx, y + dy];
            const other = u < 0 || v < 0 || u >= pw || v >= ph ? null : places[v * pw + u];
            if (!other || other[0] !== ramp) continue;
            const w = (dx ? 1 : 2) * (dy ? 1 : 2);
            sum += other[1] * w;
            weight += w;
          }
        const gx = (height(x + 1, y) - height(x - 1, y)) / 2;
        const gy = (height(x, y + 1) - height(x, y - 1)) / 2;
        const slope = Math.hypot(gx, gy, 1);
        const light = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / slope - LIGHT[2];
        const soft = at * 0.5 + (sum / weight) * 0.5;
        data[i] = toneAt(ramp, Math.max(0.5, soft + light * (light > 0 ? 1.25 : 1.05) * strength));
      }
    for (let i = 0; i < n; i++) if ((before[i] as number) & 255) lit[i] = 1;
    return this;
  }

  /** Draws a part on its own layer, models and outlines it, then lays it on top. */
  part(draw: (layer: Surface) => void, outlined = true, strength = 1): this {
    const layer = new Surface(this.w, this.h, this.k);
    draw(layer);
    layer.relief(strength);
    if (outlined) layer.outline();
    return this.stamp(layer, 0, 0);
  }

  stamp(other: Surface, x: number, y: number): this {
    const [left, top] = [Math.round(x * this.k), Math.round(y * this.k)];
    for (let j = 0; j < other.ph; j++)
      for (let i = 0; i < other.pw; i++) {
        const c = other.at(i, j);
        if (!(c & 255)) continue;
        this.dot(left + i, top + j, c);
        const [u, v] = [left + i, top + j];
        if (u >= 0 && v >= 0 && u < this.pw && v < this.ph) this.lit[v * this.pw + u] = other.lit[j * other.pw + i] as number;
      }
    return this;
  }

  /**
   * One unit of outline in a dark shade of whatever it touches. A fine picture
   * has room for two: a coloured one against the thing, lighter towards the
   * light, and a dark one around it.
   */
  outline(strength = 0.78): this {
    if (this.k === 1) return this.ring((near) => mix(near, INK, strength));
    if (this.soft) return this.ring((near, lit) => (isSign(near) ? INK : toneAt(placeOf(near)[0], lit ? 1 : 0)));
    this.ring((near, lit) => (isSign(near) ? INK : toneAt(placeOf(near)[0], lit ? 0.5 : 0)));
    for (let i = 1; i < this.k; i++) this.ring((near) => (isSign(near) ? INK : toneAt(placeOf(near)[0], -1)));
    return this;
  }
  private ring(shade: (near: Colour, lit: boolean) => Colour): this {
    const before = this.data.slice();
    const { pw, ph } = this;
    const at = (x: number, y: number): Colour => (x < 0 || y < 0 || x >= pw || y >= ph ? CLEAR : (before[y * pw + x] as number));
    this.dots((x, y) => {
      if (at(x, y) & 255) return undefined;
      const sides = [at(x, y + 1), at(x + 1, y), at(x - 1, y), at(x, y - 1)];
      const side = sides.findIndex((c) => (c & 255) === 255);
      return side < 0 ? undefined : shade(sides[side] as Colour, side < 2);
    });
    before.forEach((c, i) => {
      if (!(c & 255) && (this.data[i] as number) & 255) this.lit[i] = 1;
    });
    return this;
  }

  /**
   * Turns the solid ink line of an old drawing into the thin coloured one:
   * the outer pixel goes, the inner one takes the shade of what it encloses.
   */
  soften(): this {
    if (this.k === 1) return this;
    const { pw, ph } = this;
    const before = this.data.slice();
    const at = (x: number, y: number): Colour => (x < 0 || y < 0 || x >= pw || y >= ph ? CLEAR : (before[y * pw + x] as number));
    const around = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ] as const;
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        if (at(x, y) !== INK) continue;
        const open = around.slice(0, 4).some(([dx, dy]) => !(at(x + dx, y + dy) & 255));
        let near: Colour = CLEAR;
        let lit = false;
        for (const reach of [1, 2]) {
          const i = around.findIndex(([dx, dy]) => {
            const c = at(x + dx * reach, y + dy * reach);
            return (c & 255) === 255 && !isSign(c);
          });
          if (i < 0) continue;
          const [dx, dy] = around[i] as readonly [number, number];
          near = at(x + dx * reach, y + dy * reach);
          lit = dx + dy > 0;
          break;
        }
        this.data[y * pw + x] = open ? CLEAR : near ? toneAt(placeOf(near)[0], lit ? 0.5 : 0) : INK;
      }
    return this;
  }

  /** Copies the left half onto the right half. */
  mirror(): this {
    for (let y = 0; y < this.ph; y++)
      for (let x = 0; x < this.pw >> 1; x++) this.data[y * this.pw + this.pw - 1 - x] = this.data[y * this.pw + x] as number;
    return this;
  }

  map(change: (colour: Colour, x: number, y: number) => Colour): Surface {
    const out = new Surface(this.w, this.h, this.k);
    this.data.forEach((c, i) => {
      if (c & 255) out.data[i] = change(c, (i % this.pw) / this.k, Math.floor(i / this.pw) / this.k);
    });
    out.lit.set(this.lit);
    return out;
  }
}

/** Cuts away empty edges. */
export function trim(s: Surface): Surface {
  let [x0, y0, x1, y1] = [s.pw, s.ph, 0, 0];
  s.data.forEach((c, i) => {
    if (!(c & 255)) return;
    const x = i % s.pw;
    const y = Math.floor(i / s.pw);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  });
  return new Surface((x1 - x0 + 1) / s.k, (y1 - y0 + 1) / s.k, s.k).dots((x, y) => s.at(x + x0, y + y0));
}

/** A new picture: drawn, given room for its outline, outlined and trimmed. */
export function sprite(w: number, h: number, draw: (s: Surface) => void, outlined = true): Surface {
  const make = (k: number): Surface => {
    const before = outdoors;
    outdoors = true;
    const s = new Surface(w, h, k);
    draw(s);
    if (outlined) s.relief();
    const padded = new Surface(w + 2, h + 2, k).stamp(s, 1, 1);
    const done = trim(outlined ? padded.outline() : padded);
    outdoors = before;
    return done;
  };
  const s = make(FINE);
  s.again = make;
  return s;
}

/** An icon keeps its full square, so that rows of icons line up. */
/** Paints with the thin, coloured outline of things that stand in the world. */
export function softly<T>(paint: () => T): T {
  const before = outdoors;
  outdoors = true;
  const done = paint();
  outdoors = before;
  return done;
}

export function icon(draw: (s: Surface) => void, size = 16): Surface {
  const make = (k: number): Surface => {
    const s = new Surface(size, size, k);
    draw(s);
    return s.relief().outline();
  };
  const s = make(FINE);
  s.again = make;
  return s;
}

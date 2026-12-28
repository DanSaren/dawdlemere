import { CLEAR, type Colour, INK, mix, type Ramp } from './palette.ts';

type Point = readonly [number, number];

/** Light falls from the upper left, everywhere. */
const LIGHT = (() => {
  const v = [-0.5, -0.72, 0.52] as const;
  const n = Math.hypot(...v);
  return v.map((c) => c / n) as [number, number, number];
})();

const tone = (light: number, ramp: Ramp): Colour => (light < 0.12 ? ramp[1] : light < 0.7 ? ramp[2] : light < 0.93 ? ramp[3] : ramp[4]);

/** A small picture and the few brushes everything in the game is drawn with. */
export class Surface {
  readonly data: Uint32Array;
  readonly w: number;
  readonly h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
  }

  get(x: number, y: number): Colour {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? CLEAR : (this.data[y * this.w + x] as number);
  }

  set(x: number, y: number, colour: Colour): this {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const a = colour & 255;
    const under = this.data[y * this.w + x] as number;
    this.data[y * this.w + x] = a === 255 || (under & 255) === 0 ? colour : mix(under, (colour | 255) >>> 0, a / 255);
    return this;
  }

  /** Fills every pixel for which `inside` returns a colour. */
  fill(paint: (x: number, y: number) => Colour | undefined): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = paint(x, y);
        if (c) this.set(x, y, c);
      }
    return this;
  }

  rect(x: number, y: number, w: number, h: number, colour: Colour): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, colour);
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
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      for (let a = 0; a < width; a++) for (let b = 0; b < width; b++) this.set(Math.round(x) + a, Math.round(y) + b, colour);
    }
    return this;
  }

  /** A ball, egg or dome with three to four tones. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, shift = 0): this {
    return this.fill((x, y) => {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) return undefined;
      return tone(dx * LIGHT[0] + dy * LIGHT[1] + Math.sqrt(1 - d) * LIGHT[2] + shift, ramp);
    });
  }

  /** A polygon in one colour, or shaded from its upper left to its lower right. */
  poly(points: readonly Point[], paint: Colour | Ramp): this {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return this.fill((x, y) => {
      const px = x + 0.5;
      const py = y + 0.5;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i] as Point;
        const [bx, by] = points[j] as Point;
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      if (!inside) return undefined;
      if (typeof paint === 'number') return paint;
      const t = ((px - x0) / Math.max(1, x1 - x0) + (py - y0) / Math.max(1, y1 - y0)) / 2;
      return t < 0.28 ? paint[3] : t < 0.62 ? paint[2] : paint[1];
    });
  }

  /** Stamps rows of characters; characters missing from the legend stay clear. */
  grid(x: number, y: number, rows: string, legend: Record<string, Colour>): this {
    rows
      .replace(/^\n|\n\s*$/g, '')
      .split('\n')
      .forEach((row, j) => {
        [...row].forEach((c, i) => {
          const colour = legend[c];
          if (colour) this.set(x + i, y + j, colour);
        });
      });
    return this;
  }

  /** Draws a part on its own layer, outlines it, then lays it on top. */
  part(draw: (layer: Surface) => void, outlined = true): this {
    const layer = new Surface(this.w, this.h);
    draw(layer);
    if (outlined) layer.outline();
    return this.stamp(layer, 0, 0);
  }

  stamp(other: Surface, x: number, y: number): this {
    for (let j = 0; j < other.h; j++)
      for (let i = 0; i < other.w; i++) {
        const c = other.get(i, j);
        if (c & 255) this.set(x + i, y + j, c);
      }
    return this;
  }

  /** One pixel of outline in a dark shade of whatever it touches. */
  outline(strength = 0.78): this {
    const before = this.data.slice();
    const at = (x: number, y: number): Colour =>
      x < 0 || y < 0 || x >= this.w || y >= this.h ? CLEAR : (before[y * this.w + x] as number);
    return this.fill((x, y) => {
      if (at(x, y) & 255) return undefined;
      const near = [at(x, y + 1), at(x + 1, y), at(x - 1, y), at(x, y - 1)].find((c) => (c & 255) === 255);
      return near === undefined ? undefined : mix(near, INK, strength);
    });
  }

  /** Copies the left half onto the right half. */
  mirror(): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w >> 1; x++) this.data[y * this.w + this.w - 1 - x] = this.data[y * this.w + x] as number;
    return this;
  }

  flipX(): Surface {
    return new Surface(this.w, this.h).fill((x, y) => this.get(this.w - 1 - x, y));
  }

  map(change: (colour: Colour, x: number, y: number) => Colour): Surface {
    const out = new Surface(this.w, this.h);
    this.data.forEach((c, i) => {
      if (c & 255) out.data[i] = change(c, i % this.w, Math.floor(i / this.w));
    });
    return out;
  }
}

/** Cuts away empty edges. */
export function trim(s: Surface): Surface {
  let [x0, y0, x1, y1] = [s.w, s.h, 0, 0];
  s.data.forEach((c, i) => {
    if (!(c & 255)) return;
    const x = i % s.w;
    const y = Math.floor(i / s.w);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  });
  return new Surface(x1 - x0 + 1, y1 - y0 + 1).fill((x, y) => s.get(x + x0, y + y0));
}

/** A new picture: drawn, given room for its outline, outlined and trimmed. */
export function sprite(w: number, h: number, draw: (s: Surface) => void, outlined = true): Surface {
  const s = new Surface(w, h);
  draw(s);
  const padded = new Surface(w + 2, h + 2).stamp(s, 1, 1);
  return trim(outlined ? padded.outline() : padded);
}

/** An icon keeps its full square, so that rows of icons line up. */
export function icon(draw: (s: Surface) => void, size = 16): Surface {
  const s = new Surface(size, size);
  draw(s);
  return s.outline();
}

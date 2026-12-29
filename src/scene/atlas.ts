import index from '../assets/atlas.json';
import atlasUrl from '../assets/atlas.png';
import small from '../assets/small.json';
import wardrobe from '../assets/wardrobe.json';

export type SpriteName = keyof typeof index;
export type PoseName = keyof typeof wardrobe.poses;
/** Everything that can be drawn: a sprite of the atlas, or a pose of somebody dressed. */
type Drawn = SpriteName | PoseName;
export interface Wardrobe {
  readonly image: HTMLImageElement;
  readonly index: {
    readonly size: readonly [number, number];
    readonly poses: Readonly<Record<PoseName, number>>;
    readonly boxes: readonly Box[];
    readonly layers: readonly {
      slot: string;
      looks: Readonly<Record<string, readonly (readonly [box: number, x: number, y: number] | 0)[]>>;
    }[];
  };
}
export type Box = readonly [x: number, y: number, w: number, h: number, frames?: number];
const BOXES = index as unknown as Record<SpriteName, Box>;
const SMALL = small as unknown as Partial<Record<SpriteName, Box>>;
/** Pixels of a sprite to one unit of the scene. Places and sizes in the scene are all in units. */
export const FINE = 2;
let grid = FINE;
/** To the nearest pixel of the canvas, so that nothing is drawn between two. */
export const snap = (v: number): number => Math.round(v * grid) / grid;
/** How many pixels of the canvas one unit takes. */
export function setGrid(pixels: number): void {
  grid = pixels;
}

/**
 * A picture made half as large again without going soft: of every two pixels
 * three are made, the first, the last, and their blend in between. Done once,
 * so that drawing a frame is nothing but copying.
 */
export function halfAgain(source: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const from = sheet(w, h);
  from.drawImage(source, 0, 0);
  const { data } = from.getImageData(0, 0, w, h);
  const [wide, high] = [(w * 3) / 2, (h * 3) / 2];
  const pen = sheet(wide, high);
  const out = pen.createImageData(wide, high);
  const pair = (v: number): [number, number] => {
    const first = Math.floor(v / 3) * 2;
    return v % 3 === 0 ? [first, first] : v % 3 === 2 ? [first + 1, first + 1] : [first, first + 1];
  };
  const across = Array.from({ length: wide }, (_, x) => pair(x));
  for (let y = 0, o = 0; y < high; y++) {
    const [y0, y1] = pair(y);
    for (const [x0, x1] of across) {
      const corners = [(y0 * w + x0) * 4, (y0 * w + x1) * 4, (y1 * w + x0) * 4, (y1 * w + x1) * 4] as const;
      let [r, g, b, a] = [0, 0, 0, 0];
      for (const i of corners) {
        const cover = data[i + 3] as number;
        r += (data[i] as number) * cover;
        g += (data[i + 1] as number) * cover;
        b += (data[i + 2] as number) * cover;
        a += cover;
      }
      if (a) {
        out.data[o] = r / a;
        out.data[o + 1] = g / a;
        out.data[o + 2] = b / a;
        out.data[o + 3] = a / 4;
      }
      o += 4;
    }
  }
  pen.putImageData(out, 0, 0);
  return pen.canvas;
}

const DIGITS = '0123456789.+KMBT';

export const atlasSrc = atlasUrl;
export const isSprite = (name: string): name is SpriteName => name in BOXES;
export function boxOf(name: SpriteName): Box {
  const box = BOXES[name];
  if (!box) throw new Error(`No sprite "${name}"`);
  return box;
}

/** The drawing made for half the size, if there is one. */
export const smallBoxOf = (name: SpriteName): Box | undefined => SMALL[name];

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error(`Could not load ${src.slice(0, 80)}`));
    image.src = src;
  });
}

export function sheet(w: number, h: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const pen = canvas.getContext('2d', { willReadFrequently: false }) as CanvasRenderingContext2D;
  pen.imageSmoothingEnabled = false;
  return pen;
}

export interface Look {
  frame?: number;
  flip?: boolean;
  /** Paints the whole sprite in one colour: a flash when hit, a shadow for the unknown. */
  tint?: 'white' | 'glow' | 'dark';
  /** Width and height as a share of the real ones. */
  wide?: number;
  tall?: number;
  /** How far to the side each height is, from the foot (0) to the top (1), in units. */
  sway?: ((h: number) => number) | undefined;
  turn?: number;
  alpha?: number;
  /** In its own colours, whatever the light of the place: for things that shine, or are only signs. */
  plain?: boolean;
}

/** What the light of a place does to everybody in it. */
export interface Shade {
  readonly light: number;
  readonly bounce: number;
  readonly shadow: number;
}
const parts = (c: number): [number, number, number] => [c >> 16, (c >> 8) & 255, c & 255];

/** A sheet of sprites and where each one is on it: the atlas itself, or a figure in colours of its own. */
export interface Source {
  readonly image: CanvasImageSource;
  readonly boxes: ReadonlyMap<Drawn, Box> | null;
  /** Sprites cut out so far, lit and at the size they are needed in. */
  readonly cut: Map<string, HTMLCanvasElement>;
}
/** Beyond this many cut sprites the oldest go: a long session sees a great many things. */
const KEEP = 600;

/** Draws sprites by name, standing on the point given: bottom centre. */
export class Atlas {
  readonly main: Source;
  /** Pixels of the canvas to one of a sprite: one, or one and a half. */
  private dots = 1;
  private shade: Shade | null = null;
  private readonly sources: Source[] = [];

  readonly wardrobe: Wardrobe;

  constructor(source: HTMLImageElement, clothes: HTMLImageElement) {
    this.wardrobe = { image: clothes, index: wardrobe as unknown as Wardrobe['index'] };
    this.main = this.source(source, null);
  }

  source(image: CanvasImageSource, boxes: Source['boxes']): Source {
    const made: Source = { image, boxes, cut: new Map() };
    this.sources.push(made);
    return made;
  }
  drop(source: Source): void {
    const at = this.sources.indexOf(source);
    if (at > 0) this.sources.splice(at, 1);
  }

  /** Another place, or another size: everything has to be lit and cut anew. */
  adapt(dots: number, shade: Shade | null): void {
    if (dots === this.dots && shade === this.shade) return;
    this.dots = dots;
    this.shade = shade;
    for (const s of this.sources) s.cut.clear();
  }
  get size(): number {
    return this.dots;
  }

  /** One frame, cut out once and kept. */
  private frame(from: Source, name: Drawn, frame: number, mode: 'lit' | 'plain' | 'glow' | 'dark' | 'shadow'): HTMLCanvasElement {
    const key = `${name}/${frame}/${mode}`;
    const known = from.cut.get(key);
    if (known) return known;
    const [bx, by, w, h] = this.boxOf(from, name);
    let pen = sheet(w, h);
    pen.drawImage(from.image, bx + frame * w, by, w, h, 0, 0, w, h);
    if (mode === 'lit' && this.shade) light(pen, w, h, this.shade);
    else if (mode !== 'lit' && mode !== 'plain') {
      pen.globalCompositeOperation = 'source-in';
      pen.fillStyle =
        mode === 'glow' ? '#fffdf0' : mode === 'dark' ? '#15121f' : `#${(this.shade?.shadow ?? 0x1c1726).toString(16).padStart(6, '0')}`;
      pen.fillRect(0, 0, w, h);
    }
    if (this.dots !== 1) pen = halfAgain(pen.canvas, w, h).getContext('2d') as CanvasRenderingContext2D;
    if (from.cut.size > KEEP) from.cut.delete(from.cut.keys().next().value as string);
    from.cut.set(key, pen.canvas);
    return pen.canvas;
  }

  /** The shape of a sprite alone, at the size of everything else. */
  outline(name: SpriteName): HTMLCanvasElement {
    return this.frame(this.main, name, 0, 'shadow');
  }

  draw(pen: CanvasRenderingContext2D, name: Drawn, x: number, y: number, look: Look = {}, from: Source = this.main): void {
    if (look.tint === 'white') {
      // A flash, with the shape still showing through it.
      const { tint: _, ...plainly } = look;
      this.draw(pen, name, x, y, plainly, from);
      return this.draw(pen, name, x, y, { ...plainly, tint: 'glow', alpha: (look.alpha ?? 1) * 0.62 }, from);
    }
    const { frame = 0, flip, tint, wide = 1, tall = 1, sway, turn = 0, alpha = 1, plain } = look;
    const image = this.frame(from, name, frame, tint ?? (plain ? 'plain' : 'lit'));
    const k = FINE * this.dots;
    const [w, h] = [snap((image.width / k) * wide), snap((image.height / k) * tall)];
    const before = pen.globalAlpha;
    if (alpha !== 1) pen.globalAlpha = before * alpha;
    if (!flip && !turn && !sway) pen.drawImage(image, snap(x - w / 2), snap(y - h), w, h);
    else {
      pen.save();
      pen.translate(snap(x), snap(y));
      if (turn) {
        pen.translate(0, -h / 2);
        pen.rotate(turn);
        pen.translate(0, h / 2);
      }
      if (flip) pen.scale(-1, 1);
      if (sway) this.strips(pen, image, w, h, sway, flip === true);
      else pen.drawImage(image, -snap(w / 2), -h, w, h);
      pen.restore();
    }
    pen.globalAlpha = before;
  }

  /** Rows that move to the side by whole pixels, neighbours with the same step together. */
  private strips(
    pen: CanvasRenderingContext2D,
    image: HTMLCanvasElement,
    w: number,
    h: number,
    sway: (h: number) => number,
    flip: boolean,
  ): void {
    const rows = image.height;
    const shift = (row: number): number => snap(sway(1 - (row + 0.5) / rows)) * (flip ? -1 : 1);
    let start = 0;
    let now = shift(0);
    for (let row = 1; row <= rows; row++) {
      const next = row < rows ? shift(row) : Number.NaN;
      if (next === now) continue;
      const [top, bottom] = [snap((start / rows) * h), snap((row / rows) * h)];
      if (bottom > top) pen.drawImage(image, 0, start, image.width, row - start, now - snap(w / 2), top - h, w, bottom - top);
      start = row;
      now = next;
    }
  }

  /**
   * The shadow somebody casts: their own shape, laid on the ground, away from
   * the light. Laid down once and from then on only copied.
   */
  cast(
    pen: CanvasRenderingContext2D,
    name: Drawn,
    x: number,
    y: number,
    lie: readonly [number, number],
    look: Look = {},
    from: Source = this.main,
  ): void {
    const { frame = 0, flip = false, wide = 1, tall = 1, alpha = 0.3 } = look;
    const image = this.laid(from, name, frame, flip, lie);
    const k = FINE * this.dots;
    // The foot is where the middle of the sprite stands on the ground.
    const across = this.boxOf(from, name)[2] / FINE;
    const before = pen.globalAlpha;
    if (alpha !== 1) pen.globalAlpha = before * alpha;
    pen.drawImage(image, snap(x - (across / 2) * wide), snap(y - 0.5), snap((image.width / k) * wide), snap((image.height / k) * tall));
    pen.globalAlpha = before;
  }
  private boxOf(from: Source, name: Drawn): Box {
    return from.boxes?.get(name) ?? boxOf(name as SpriteName);
  }
  private laid(from: Source, name: Drawn, frame: number, flip: boolean, [lx, ly]: readonly [number, number]): HTMLCanvasElement {
    const key = `${name}/${frame}/laid${flip ? '/flip' : ''}`;
    const known = from.cut.get(key);
    if (known) return known;
    const image = this.frame(from, name, frame, 'shadow');
    const pen = sheet(Math.ceil(image.width + image.height * lx), Math.ceil(image.height * ly));
    // Row by row: the higher a part is, the further away its shadow falls.
    pen.setTransform(1, 0, -lx, -ly, 0, 0);
    if (flip) pen.transform(-1, 0, 0, 1, image.width, 0);
    pen.drawImage(image, 0, -image.height);
    from.cut.set(key, pen.canvas);
    return pen.canvas;
  }

  number(
    pen: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    colour: 'white' | 'gold' | 'red' | 'green',
    alpha = 1,
    size = 1,
  ): void {
    const name = `digits-${colour}` as SpriteName;
    const step = 4 * size;
    const before = pen.globalAlpha;
    if (alpha !== 1) pen.globalAlpha = before * alpha;
    let left = x - ((text.length - 1) * step) / 2;
    for (const c of text) {
      this.draw(pen, name, left, y + 7 * size, { frame: DIGITS.indexOf(c), plain: true, wide: size, tall: size });
      left += step;
    }
    pen.globalAlpha = before;
  }

  /**
   * A tool turned in the hand. Turning small pictures tears their edges, so it
   * is enlarged with round corners first, turned, and only then made small.
   */
  turned(name: SpriteName, degrees: number): HTMLCanvasElement {
    const angle = Math.round(degrees / 5) * 5;
    const key = `${name}/turned/${angle}`;
    const known = this.main.cut.get(key);
    if (known) return known;
    const [bx, by, w, h] = boxOf(name);
    let pen = sheet(w, h);
    pen.drawImage(this.main.image, bx, by, w, h, 0, 0, w, h);
    if (this.shade) light(pen, w, h, this.shade);
    const from = twice(twice(pen.getImageData(0, 0, w, h)));
    const size = Math.ceil(Math.hypot(w, h) / 2) * 2;
    pen = sheet(size, size);
    const out = pen.createImageData(size, size);
    const [cos, sin] = [Math.cos((-angle * Math.PI) / 180), Math.sin((-angle * Math.PI) / 180)];
    const [src, to] = [new Uint32Array(from.data.buffer), new Uint32Array(out.data.buffer)];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [dx, dy] = [x + 0.5 - size / 2, y + 0.5 - size / 2];
        const u = Math.floor((dx * cos - dy * sin + w / 2) * 4);
        const v = Math.floor((dx * sin + dy * cos + h / 2) * 4);
        if (u >= 0 && v >= 0 && u < from.width && v < from.height) to[y * size + x] = src[v * from.width + u] as number;
      }
    pen.putImageData(out, 0, 0);
    const canvas = this.dots === 1 ? pen.canvas : halfAgain(pen.canvas, size, size);
    this.main.cut.set(key, canvas);
    return canvas;
  }
}

/** A cut-out with one set of colours exchanged for another. */
export function recolour(from: CanvasImageSource, [bx, by, w, h]: Box, swap: ReadonlyMap<number, number>): HTMLCanvasElement {
  const pen = sheet(w, h);
  pen.drawImage(from, bx, by, w, h, 0, 0, w, h);
  if (!swap.size) return pen.canvas;
  const pixels = pen.getImageData(0, 0, w, h);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const to = swap.get(((data[i] as number) << 16) | ((data[i + 1] as number) << 8) | (data[i + 2] as number));
    if (to === undefined || !data[i + 3]) continue;
    data[i] = to >> 16;
    data[i + 1] = (to >> 8) & 255;
    data[i + 2] = to & 255;
  }
  pen.putImageData(pixels, 0, 0);
  return pen.canvas;
}

/** Doubles a picture and rounds its corners. */
function twice(from: ImageData): ImageData {
  const { width: w, height: h } = from;
  const out = new ImageData(w * 2, h * 2);
  const [src, to] = [new Uint32Array(from.data.buffer), new Uint32Array(out.data.buffer)];
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : (src[y * w + x] as number));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [e, up, left, right, down] = [at(x, y), at(x, y - 1), at(x - 1, y), at(x + 1, y), at(x, y + 1)];
      const o = y * 2 * w * 2 + x * 2;
      to[o] = left === up && left !== down && up !== right ? left : e;
      to[o + 1] = up === right && up !== left && right !== down ? right : e;
      to[o + w * 2] = left === down && left !== up && down !== right ? left : e;
      to[o + w * 2 + 1] = down === right && down !== left && right !== up ? right : e;
    }
  return out;
}

/** The colour of the light on top, and what the ground throws back from below. */
function light(pen: CanvasRenderingContext2D, w: number, h: number, shade: Shade): void {
  const pixels = pen.getImageData(0, 0, w, h);
  const { data } = pixels;
  const [lr, lg, lb] = parts(shade.light);
  const [br, bg, bb] = parts(shade.bounce);
  for (let y = 0, i = 0; y < h; y++) {
    const low = Math.max(0, (y / h - 0.52) / 0.48);
    const back = low * low * 0.4;
    for (let x = 0; x < w; x++, i += 4) {
      if (!data[i + 3]) continue;
      data[i] = ((data[i] as number) * lr * (1 - back)) / 255 + br * back;
      data[i + 1] = ((data[i + 1] as number) * lg * (1 - back)) / 255 + bg * back;
      data[i + 2] = ((data[i + 2] as number) * lb * (1 - back)) / 255 + bb * back;
    }
  }
  pen.putImageData(pixels, 0, 0);
}

let shared: Atlas | null = null;
/** The scene has an atlas to itself, because it enlarges its sheet. The page shares another. */
export function openAtlas(source: HTMLImageElement, clothes: HTMLImageElement): Atlas {
  shared = new Atlas(source, clothes);
  return new Atlas(source, clothes);
}
export function sheetAtlas(): Atlas {
  if (!shared) throw new Error('The atlas is not loaded yet');
  return shared;
}

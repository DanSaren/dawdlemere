import index from '../assets/atlas.json';
import atlasUrl from '../assets/atlas.png';
import small from '../assets/small.json';

export type SpriteName = keyof typeof index;
type Box = readonly [x: number, y: number, w: number, h: number, frames?: number];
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

/** A sheet of sprites, and the same sheet at the size it is needed in. */
export class Sheet {
  private large: HTMLCanvasElement | null = null;
  private readonly base: CanvasImageSource & { readonly width: number; readonly height: number };
  constructor(base: HTMLImageElement | HTMLCanvasElement) {
    this.base = base;
  }
  at(dots: number): CanvasImageSource {
    if (dots === 1) {
      this.large = null;
      return this.base;
    }
    this.large ??= halfAgain(this.base, this.base.width, this.base.height);
    return this.large;
  }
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
  tint?: 'white' | 'dark';
  /** Height as a share of the real one, for breathing. */
  squash?: number;
  turn?: number;
  alpha?: number;
}

/** Draws sprites by name, standing on the point given: bottom centre. */
export class Atlas {
  private readonly tints = new Map<string, Sheet>();
  private readonly source: HTMLImageElement;
  private readonly sheet: Sheet;
  /** Pixels of the canvas to one of a sprite: one, or one and a half. */
  dots = 1;

  constructor(source: HTMLImageElement) {
    this.source = source;
    this.sheet = new Sheet(source);
  }

  draw(pen: CanvasRenderingContext2D, name: SpriteName, x: number, y: number, look: Look = {}, from = this.sheet, box = boxOf(name)): void {
    const [bx, by, w, h] = box;
    const { frame = 0, flip, tint, squash = 1, turn = 0, alpha = 1 } = look;
    const { dots } = this;
    const image = (tint ? this.tinted(name, frame, tint) : from).at(dots);
    const sx = tint ? 0 : (bx + frame * w) * dots;
    const sy = tint ? 0 : by * dots;
    const [sw, sh] = [w * dots, h * dots];
    const [wide, tall] = [w / FINE, snap((h / FINE) * squash)];
    const [left, top] = [snap(x - wide / 2), snap(y - tall)];
    if (!flip && !turn && alpha === 1) {
      pen.drawImage(image, sx, sy, sw, sh, left, top, wide, tall);
      return;
    }
    pen.save();
    pen.globalAlpha *= alpha;
    pen.translate(left + wide / 2, top + tall / 2);
    if (turn) pen.rotate(turn);
    if (flip) pen.scale(-1, 1);
    pen.drawImage(image, sx, sy, sw, sh, -wide / 2, -tall / 2, wide, tall);
    pen.restore();
  }

  number(pen: CanvasRenderingContext2D, text: string, x: number, y: number, colour: 'white' | 'gold' | 'red' | 'green', alpha = 1): void {
    const name = `digits-${colour}` as SpriteName;
    const [bx, by, w, h] = boxOf(name);
    const { dots } = this;
    const image = this.sheet.at(dots);
    pen.globalAlpha = alpha;
    let left = snap(x - (text.length * 4 + 1) / 2);
    for (const c of text) {
      pen.drawImage(image, (bx + DIGITS.indexOf(c) * w) * dots, by * dots, w * dots, h * dots, left, snap(y), w / FINE, h / FINE);
      left += 4;
    }
    pen.globalAlpha = 1;
  }

  private tinted(name: SpriteName, frame: number, tint: 'white' | 'dark'): Sheet {
    const key = `${name}/${frame}/${tint}`;
    const known = this.tints.get(key);
    if (known) return known;
    const [bx, by, w, h] = boxOf(name);
    const pen = sheet(w, h);
    pen.drawImage(this.source, bx + frame * w, by, w, h, 0, 0, w, h);
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = tint === 'white' ? '#fffdf0' : '#15121f';
    pen.fillRect(0, 0, w, h);
    const tinted = new Sheet(pen.canvas);
    this.tints.set(key, tinted);
    return tinted;
  }

  /** A copy of some sprites with one set of colours exchanged for another. */
  recolour(names: readonly SpriteName[], swap: ReadonlyMap<number, number>): { source: Sheet; boxes: Map<SpriteName, Box> } {
    const boxes = new Map<SpriteName, Box>();
    let [width, height] = [0, 0];
    for (const name of names) {
      const [, , w, h, frames = 1] = boxOf(name);
      boxes.set(name, [0, height, w, h, frames]);
      width = Math.max(width, w * frames);
      height += h;
    }
    const pen = sheet(width, height);
    for (const [name, [, y, w, h, frames = 1]] of boxes) {
      const [bx, by] = boxOf(name);
      pen.drawImage(this.source, bx, by, w * frames, h, 0, y, w * frames, h);
    }
    const pixels = pen.getImageData(0, 0, width, height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
      const to = swap.get(((data[i] as number) << 16) | ((data[i + 1] as number) << 8) | (data[i + 2] as number));
      if (to === undefined || !data[i + 3]) continue;
      data[i] = to >> 16;
      data[i + 1] = (to >> 8) & 255;
      data[i + 2] = to & 255;
    }
    pen.putImageData(pixels, 0, 0);
    return { source: new Sheet(pen.canvas), boxes };
  }
}

let shared: Atlas | null = null;
/** The scene has an atlas to itself, because it enlarges its sheet. The page shares another. */
export function openAtlas(source: HTMLImageElement): Atlas {
  shared = new Atlas(source);
  return new Atlas(source);
}
export function sheetAtlas(): Atlas {
  if (!shared) throw new Error('The atlas is not loaded yet');
  return shared;
}

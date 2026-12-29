import index from '../assets/atlas.json';
import atlasUrl from '../assets/atlas.png';

export type SpriteName = keyof typeof index;
type Box = readonly [x: number, y: number, w: number, h: number, frames?: number];
const BOXES = index as unknown as Record<SpriteName, Box>;
const DIGITS = '0123456789.+KMBT';

export const atlasSrc = atlasUrl;
export const isSprite = (name: string): name is SpriteName => name in BOXES;
export function boxOf(name: SpriteName): Box {
  const box = BOXES[name];
  if (!box) throw new Error(`No sprite "${name}"`);
  return box;
}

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
  private readonly tints = new Map<string, HTMLCanvasElement>();
  private readonly source: CanvasImageSource;

  constructor(source: CanvasImageSource) {
    this.source = source;
  }

  draw(
    pen: CanvasRenderingContext2D,
    name: SpriteName,
    x: number,
    y: number,
    look: Look = {},
    source = this.source,
    box = boxOf(name),
  ): void {
    const [bx, by, w, h] = box;
    const { frame = 0, flip, tint, squash = 1, turn = 0, alpha = 1 } = look;
    const image = tint ? this.tinted(name, frame, tint) : source;
    const sx = tint ? 0 : bx + frame * w;
    const sy = tint ? 0 : by;
    const tall = Math.round(h * squash);
    const [left, top] = [Math.round(x - w / 2), Math.round(y - tall)];
    if (!flip && !turn && alpha === 1) {
      pen.drawImage(image, sx, sy, w, h, left, top, w, tall);
      return;
    }
    pen.save();
    pen.globalAlpha *= alpha;
    pen.translate(left + w / 2, top + tall / 2);
    if (turn) pen.rotate(turn);
    if (flip) pen.scale(-1, 1);
    pen.drawImage(image, sx, sy, w, h, -w / 2, -tall / 2, w, tall);
    pen.restore();
  }

  number(pen: CanvasRenderingContext2D, text: string, x: number, y: number, colour: 'white' | 'gold' | 'red' | 'green', alpha = 1): void {
    const name = `digits-${colour}` as SpriteName;
    const [bx, by, w, h] = boxOf(name);
    pen.globalAlpha = alpha;
    let left = Math.round(x - (text.length * 4 + 1) / 2);
    for (const c of text) {
      pen.drawImage(this.source, bx + DIGITS.indexOf(c) * w, by, w, h, left, Math.round(y), w, h);
      left += 4;
    }
    pen.globalAlpha = 1;
  }

  private tinted(name: SpriteName, frame: number, tint: 'white' | 'dark'): HTMLCanvasElement {
    const key = `${name}/${frame}/${tint}`;
    const known = this.tints.get(key);
    if (known) return known;
    const [bx, by, w, h] = boxOf(name);
    const pen = sheet(w, h);
    pen.drawImage(this.source, bx + frame * w, by, w, h, 0, 0, w, h);
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = tint === 'white' ? '#fffdf0' : '#15121f';
    pen.fillRect(0, 0, w, h);
    this.tints.set(key, pen.canvas);
    return pen.canvas;
  }

  /** A copy of some sprites with one set of colours exchanged for another. */
  recolour(names: readonly SpriteName[], swap: ReadonlyMap<number, number>): { source: HTMLCanvasElement; boxes: Map<SpriteName, Box> } {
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
    return { source: pen.canvas, boxes };
  }
}

let shared: Atlas | null = null;
/** One atlas for the picture and the page alike. */
export function shareAtlas(source: HTMLImageElement): Atlas {
  shared = new Atlas(source);
  return shared;
}
export function sheetAtlas(): Atlas {
  if (!shared) throw new Error('The atlas is not loaded yet');
  return shared;
}

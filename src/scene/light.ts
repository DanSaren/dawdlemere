/** The light of a place, laid over everybody in it: drifting clouds, sunbeams, lamplight and dark corners. */
import raw from '../assets/light.json';
import type { Shade } from './atlas.ts';
import { sheet, snap } from './atlas.ts';
import { ROOM_H, ROOM_W, type Room } from './rooms.ts';

type Entry = [light: number, bounce: number, shadow: number, depth: number];
const SHADES = Object.fromEntries(
  Object.entries(raw.shades as unknown as Record<string, Entry>).map(([look, [light, bounce, shadow]]) => [
    look,
    { light, bounce, shadow } satisfies Shade,
  ]),
);
export const shadeOf = (look: string): Shade | null => SHADES[look] ?? null;
const OPEN = new Set(['meadow', 'forest', 'hills', 'marsh', 'snow']);
/** How shadows lie: to the right and towards us for each unit of height. */
export const lieOf = (look: string): readonly [number, number] =>
  (OPEN.has(look) ? raw.sun.outdoors : raw.sun.indoors) as unknown as readonly [number, number];
export const HANDS = raw.hands as unknown as Record<string, readonly (readonly [x: number, y: number, angle: number, behind: number])[]>;

interface Mood {
  /** Over the whole picture, thicker towards the corners. */
  readonly rim: string;
  readonly rimAt: number;
  readonly clouds: number;
  readonly beams: number;
}
const MOODS: Readonly<Record<string, Mood>> = {
  meadow: { rim: '30,44,84', rimAt: 0.2, clouds: 0.13, beams: 0 },
  forest: { rim: '8,24,40', rimAt: 0.42, clouds: 0, beams: 0.13 },
  hills: { rim: '70,30,50', rimAt: 0.24, clouds: 0.12, beams: 0 },
  marsh: { rim: '14,34,44', rimAt: 0.36, clouds: 0.1, beams: 0 },
  snow: { rim: '60,84,150', rimAt: 0.24, clouds: 0.1, beams: 0 },
  cellar: { rim: '14,8,18', rimAt: 0.62, clouds: 0, beams: 0 },
  oak: { rim: '14,12,16', rimAt: 0.56, clouds: 0, beams: 0 },
  mine: { rim: '20,6,14', rimAt: 0.6, clouds: 0, beams: 0 },
  vault: { rim: '4,14,32', rimAt: 0.6, clouds: 0, beams: 0 },
  belfry: { rim: '8,10,34', rimAt: 0.55, clouds: 0, beams: 0 },
  workshop: { rim: '30,14,16', rimAt: 0.42, clouds: 0, beams: 0 },
};

const canvasOf = (w: number, h: number, paint: (pen: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
  const pen = sheet(w, h);
  paint(pen);
  return pen.canvas;
};
/** Everything soft is painted once, in steps: a smooth gradient would look foreign here. */
const banded = (w: number, h: number, colour: string, dark: (x: number, y: number) => number): HTMLCanvasElement =>
  canvasOf(w, h, (pen) => {
    const pixels = pen.createImageData(w, h);
    const [r = 0, g = 0, b = 0] = colour.split(',').map(Number);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const v = Math.round(dark(x + 0.5, y + 0.5) * 50) / 50;
        if (v > 0) pixels.data.set([r, g, b, v * 255], i);
      }
    pen.putImageData(pixels, 0, 0);
  });

const [CLOUD_W, CLOUD_H] = [168, 84];

export class Light {
  private rim: HTMLCanvasElement | null = null;
  private cloud: HTMLCanvasElement | null = null;
  private beam: HTMLCanvasElement | null = null;
  private readonly glow: HTMLCanvasElement;
  private lamps: Room['lights'] = [];
  private time = 0;

  constructor() {
    // Rings of light, each a clear step.
    this.glow = canvasOf(64, 64, (pen) => {
      for (const [r, a] of [
        [32, 0.05],
        [25, 0.07],
        [18, 0.09],
        [11, 0.13],
        [5, 0.2],
      ] as const) {
        pen.fillStyle = `rgba(255,196,96,${a})`;
        pen.beginPath();
        pen.arc(32, 32, r, 0, Math.PI * 2);
        pen.fill();
      }
    });
  }

  /** `k` pixels of the canvas make one unit: the cloud is painted at just that size. */
  enter(room: Room, k: number): void {
    const mood = MOODS[room.look];
    this.lamps = room.lights;
    if (!mood) return;
    this.rim = banded(
      ROOM_W,
      ROOM_H,
      mood.rim,
      (x, y) => Math.max(0, Math.hypot((x - 116) / 150, (y - 76) / 104) - 0.62) * mood.rimAt * 1.9,
    );
    this.cloud = mood.clouds
      ? banded(CLOUD_W * k, CLOUD_H * k, mood.rim, (px, py) => {
          const [x, y] = [px / k, py / k];
          const puffs = [
            [44, 44, 34, 22],
            [80, 34, 38, 26],
            [116, 46, 34, 20],
            [84, 56, 44, 16],
          ] as const;
          // Thinner at the edge, and the edge is anything but round.
          const ragged = Math.sin(x * 0.31) * 0.05 + Math.sin(y * 0.47 + x * 0.13) * 0.06;
          const near = Math.min(...puffs.map(([a, b, c, d]) => Math.hypot((x - a) / c, (y - b) / d))) + ragged;
          return near < 0.86 ? mood.clouds : near < 1 ? mood.clouds * 0.5 : 0;
        })
      : null;
    this.beam = mood.beams
      ? canvasOf(ROOM_W, ROOM_H, (pen) => {
          // Sun through the leaves, falling the way the shadows do.
          pen.fillStyle = `rgba(255,240,180,${mood.beams})`;
          for (const [x, w] of [
            [18, 16],
            [66, 9],
            [120, 22],
            [176, 12],
          ] as const) {
            pen.beginPath();
            pen.moveTo(x, 0);
            pen.lineTo(x + w, 0);
            pen.lineTo(x + w + 78, ROOM_H);
            pen.lineTo(x + 52, ROOM_H);
            pen.fill();
          }
        })
      : null;
  }

  update(dt: number): void {
    this.time += dt;
  }

  /** What never changes is laid over the picture of the room once, for good. */
  bake(pen: CanvasRenderingContext2D): void {
    for (const [x, y, size] of this.lamps) pen.drawImage(this.glow, x - size * 1.5, y - size * 1.05, size * 3, size * 2.4);
    if (this.beam) pen.drawImage(this.beam, 0, 0);
    if (this.rim) pen.drawImage(this.rim, 0, 0);
  }

  over(pen: CanvasRenderingContext2D): void {
    const { cloud, time } = this;
    if (cloud) {
      const x = ((time * 3) % 460) - 190;
      pen.drawImage(cloud, snap(x), snap(20 + Math.sin(time * 0.02) * 20), CLOUD_W, CLOUD_H);
    }
    // Flames and lanterns shine over everybody who passes.
    this.lamps.forEach(([x, y, size], i) => {
      const r = size * 0.42 * (1 + Math.sin(time * 11 + i * 1.7) * 0.06);
      pen.drawImage(this.glow, x - r, y - r, r * 2, r * 2);
    });
  }
}

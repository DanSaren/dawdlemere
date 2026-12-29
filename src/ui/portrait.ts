import { el } from '../core/dom.ts';
import type { State } from '../game/state.ts';
import { FINE, sheetAtlas } from '../scene/atlas.ts';
import { Figure, heroWear, itemSprite } from '../scene/look.ts';

const [WIDE, HIGH] = [42, 42];

/** The hero as they look right now, standing still for once. */
export function portrait(state: State): HTMLCanvasElement {
  const canvas = Object.assign(el('canvas', 'portrait-hero'), { width: WIDE * FINE, height: HIGH * FINE });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your hero');
  const pen = canvas.getContext('2d') as CanvasRenderingContext2D;
  pen.scale(FINE, FINE);
  pen.imageSmoothingEnabled = false;
  const atlas = sheetAtlas();
  const { weapon } = state.gear;
  pen.fillStyle = 'rgba(28,23,38,.35)';
  pen.beginPath();
  pen.ellipse(21, 38, 10, 3, 0, 0, Math.PI * 2);
  pen.fill();
  if (weapon) atlas.draw(pen, itemSprite(weapon), 9, 33, { flip: true });
  const figure = new Figure(atlas, heroWear(state));
  figure.draw(pen, 'hero-down', 21, 38);
  figure.leave();
  return canvas;
}

/** The same, small enough for the map: every four pixels become the one that says most about them. */
export function likeness(state: State): HTMLCanvasElement {
  const [w, h] = [28, 36];
  const large = Object.assign(el('canvas'), { width: w * FINE, height: h * FINE });
  const pen = large.getContext('2d') as CanvasRenderingContext2D;
  pen.scale(FINE, FINE);
  const figure = new Figure(sheetAtlas(), heroWear(state));
  figure.draw(pen, 'hero-down', 14, h - 2);
  figure.leave();
  const from = pen.getImageData(0, 0, w * FINE, h * FINE).data;
  const small = Object.assign(el('canvas'), { width: w, height: h });
  const out = small.getContext('2d') as CanvasRenderingContext2D;
  const to = out.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const four = [0, 1, 2, 3].map((n) => ((y * 2 + (n >> 1)) * w * 2 + x * 2 + (n % 2)) * 4).filter((n) => (from[n + 3] as number) > 128);
      if (four.length < 2) continue;
      // The darkest of a mixed four keeps eyes and outlines; an even four is averaged.
      const light = (n: number): number => (from[n] as number) + (from[n + 1] as number) + (from[n + 2] as number);
      const sorted = four.sort((a, b) => light(a) - light(b));
      const [dark, bright] = [sorted[0] as number, sorted.at(-1) as number];
      const pick = light(dark) < 150 && light(bright) - light(dark) > 330 ? [dark] : sorted;
      const n = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) to.data[n + c] = pick.reduce((sum, p) => sum + (from[p + c] as number), 0) / pick.length;
      to.data[n + 3] = 255;
    }
  out.putImageData(to, 0, 0);
  return small;
}

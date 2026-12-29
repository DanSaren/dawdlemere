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

/** The same, small enough for the map. */
export function likeness(state: State): HTMLCanvasElement {
  const canvas = Object.assign(el('canvas'), { width: 28 * FINE, height: 34 * FINE });
  const pen = canvas.getContext('2d') as CanvasRenderingContext2D;
  pen.scale(FINE, FINE);
  const figure = new Figure(sheetAtlas(), heroWear(state));
  figure.draw(pen, 'hero-down', 14, 33);
  figure.leave();
  return canvas;
}

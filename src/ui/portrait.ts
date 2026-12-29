import { el } from '../core/dom.ts';
import type { State } from '../game/state.ts';
import { FINE, sheetAtlas } from '../scene/atlas.ts';
import { drawHeld, Figure, heroColours, itemSprite } from '../scene/look.ts';

const [WIDE, HIGH] = [34, 34];

/** The hero as they look right now, standing still for once. */
export function portrait(state: State): HTMLCanvasElement {
  const canvas = Object.assign(el('canvas', 'portrait-hero'), { width: WIDE * FINE, height: HIGH * FINE });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your hero');
  const pen = canvas.getContext('2d') as CanvasRenderingContext2D;
  pen.scale(FINE, FINE);
  pen.imageSmoothingEnabled = false;
  const atlas = sheetAtlas();
  const { shield, weapon } = state.gear;
  pen.fillStyle = 'rgba(28,23,38,.35)';
  pen.beginPath();
  pen.ellipse(17, 29, 9, 3, 0, 0, Math.PI * 2);
  pen.fill();
  if (weapon) drawHeld(atlas, pen, itemSprite(weapon), 9, 23, -0.35, true);
  new Figure(atlas, ...heroColours(state)).draw(pen, 17, 30, 'down');
  if (shield) atlas.draw(pen, itemSprite(shield), 25, 30);
  return canvas;
}

import { atlasSrc, boxOf, FINE, type SpriteName, smallBoxOf } from '../scene/atlas.ts';

let sheetSize: [number, number] = [256, 256];
export function setSheetSize(w: number, h: number): void {
  sheetSize = [w, h];
  document.documentElement.style.setProperty('--atlas', `url("${atlasSrc}")`);
}

/**
 * A sprite as part of the page. The scale counts screen pixels to a unit, so
 * a sign of sixteen units is 32 pixels wide at 2. Half that size has its own,
 * simpler drawing.
 */
export function icon(name: SpriteName, scale = 2, frame = 0): HTMLElement {
  const small = scale < FINE ? smallBoxOf(name) : undefined;
  const [x, y, w, h] = small ?? boxOf(name);
  const by = small ? scale : scale / FINE;
  const node = document.createElement('i');
  node.className = 'icon';
  node.style.cssText = `width:${w * by}px;height:${h * by}px;background-size:${sheetSize[0] * by}px ${sheetSize[1] * by}px;background-position:-${(x + frame * w) * by}px -${y * by}px`;
  return node;
}

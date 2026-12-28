import { atlasSrc, boxOf, type SpriteName } from '../scene/atlas.ts';

let sheetSize: [number, number] = [256, 256];
export function setSheetSize(w: number, h: number): void {
  sheetSize = [w, h];
  document.documentElement.style.setProperty('--atlas', `url("${atlasSrc}")`);
}

/** A sprite as part of the page, enlarged by whole steps. */
export function icon(name: SpriteName, scale = 2, frame = 0): HTMLElement {
  const [x, y, w, h] = boxOf(name);
  const node = document.createElement('i');
  node.className = 'icon';
  node.style.cssText = `width:${w * scale}px;height:${h * scale}px;background-size:${sheetSize[0] * scale}px ${sheetSize[1] * scale}px;background-position:-${(x + frame * w) * scale}px -${y * scale}px`;
  return node;
}

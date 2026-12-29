/** Every piece of gear in every pose, cut to size. Pieces that look the same in two poses are kept once. */
import { HIGH, LAYERS, paintLayer, WIDE } from './sprites/outfit.ts';
import { POSES } from './sprites/poses.ts';
import { FINE, Surface } from './surface.ts';

/** Where a piece is on the sheet, and where on the figure; nothing where it is not seen. */
type Place = readonly [box: number, x: number, y: number] | 0;
export interface Wardrobe {
  readonly size: readonly [w: number, h: number];
  /** The poses in order, each with its number of frames. */
  readonly poses: Record<string, number>;
  readonly boxes: (readonly [x: number, y: number, w: number, h: number])[];
  readonly layers: { slot: string; looks: Record<string, Place[]> }[];
}
interface Piece {
  readonly cut: Surface;
  readonly n: number;
}

function crop(s: Surface): { cut: Surface; x: number; y: number } | null {
  let [x0, y0, x1, y1] = [s.pw, s.ph, -1, -1];
  for (let y = 0; y < s.ph; y++)
    for (let x = 0; x < s.pw; x++)
      if (s.at(x, y) & 255) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  if (x1 < 0) return null;
  const cut = new Surface(x1 - x0 + 1, y1 - y0 + 1, 1);
  cut.dots((x, y) => s.at(x + x0, y + y0) || undefined);
  return { cut, x: x0, y: y0 };
}

export function paintWardrobe(): { sheet: Surface; index: Wardrobe } {
  const pieces = new Map<string, Piece>();
  const frames = Object.values(POSES).flatMap(({ side, moments, shield }) => moments.map((m) => ({ side, m, shield })));
  const layers = LAYERS.map((layer) => ({
    slot: layer.slot,
    looks: Object.fromEntries(
      layer.looks.map((look) => [
        look,
        frames.map(({ side, m, shield }): Place => {
          const found = crop(paintLayer(layer, look, side, m, shield));
          if (!found) return 0;
          const key = `${found.cut.pw}/${found.cut.data.join()}`;
          const piece = pieces.get(key) ?? { cut: found.cut, n: pieces.size };
          pieces.set(key, piece);
          return [piece.n, found.x, found.y];
        }),
      ]),
    ),
  }));
  // Tallest first, in rows.
  const width = 512;
  const boxes: Wardrobe['boxes'] = [];
  const placed: [Surface, number, number][] = [];
  let [x, y, row] = [0, 0, 0];
  for (const { cut, n } of [...pieces.values()].sort((a, b) => b.cut.ph - a.cut.ph || a.n - b.n)) {
    if (x + cut.pw > width) [x, y, row] = [0, y + row + 1, 0];
    boxes[n] = [x, y, cut.pw, cut.ph];
    placed.push([cut, x, y]);
    x += cut.pw + 1;
    row = Math.max(row, cut.ph);
  }
  const sheet = new Surface(width, y + row, 1);
  for (const [cut, px, py] of placed) sheet.stamp(cut, px, py);
  return {
    sheet,
    index: {
      size: [WIDE * FINE, HIGH * FINE],
      poses: Object.fromEntries(Object.entries(POSES).map(([name, { moments }]) => [name, moments.length])),
      boxes,
      layers,
    },
  };
}

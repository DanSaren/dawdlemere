/**
 * The things painted into the picture of a room, cut out of it again, so that
 * somebody can walk behind a tree or a fence. Being pieces of the picture they
 * match it exactly, light and shadow included.
 */
import { type Atlas, FINE, isSprite, sheet, snap } from './atlas.ts';
import type { Room } from './rooms.ts';

interface Thing {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly tree: boolean;
  readonly cut: HTMLCanvasElement;
  shaken: number;
}
/** The space somebody takes up: left, right, top, and where they stand. */
export type Space = readonly [left: number, right: number, top: number, foot: number];
const SHAKE = 0.5;

export class Stage {
  private things: Thing[] = [];

  /** Cuts everything out of the picture, at the size it is shown in. */
  enter(room: Room, picture: CanvasImageSource, atlas: Atlas): void {
    const k = FINE * atlas.size;
    this.things = room.things.flatMap(([name, left, foot]) => {
      if (!isSprite(name)) return [];
      const mask = atlas.outline(name);
      const [w, h] = [mask.width / k, mask.height / k];
      const pen = sheet(mask.width, mask.height);
      pen.drawImage(mask, 0, 0);
      pen.globalCompositeOperation = 'source-in';
      const [x, y] = [Math.round(left * k), Math.round((foot - h) * k)];
      pen.drawImage(picture, -x, -y);
      return [{ x: x / k, y: foot, w, h, tree: name.includes('-tree-'), cut: pen.canvas, shaken: 0 }];
    });
  }
  update(dt: number): void {
    for (const t of this.things) t.shaken = Math.max(0, t.shaken - dt);
  }

  /** Makes the tree nearest to a point tremble; tells where its crown is. */
  shake(x: number, y: number): readonly [number, number] | null {
    let best: Thing | undefined;
    let near = 34;
    for (const t of this.things) {
      const far = Math.hypot(t.x + t.w / 2 - x, t.y - y);
      if (t.tree && far < near) [best, near] = [t, far];
    }
    if (!best) return null;
    best.shaken = SHAKE;
    return [best.x + best.w / 2, best.y - best.h * 0.65];
  }

  /** Whatever stands in front of one of these, or is moving itself. */
  inFront(spaces: readonly Space[]): { y: number; draw: (pen: CanvasRenderingContext2D) => void }[] {
    return this.things
      .filter(
        (t) => t.shaken > 0 || spaces.some(([l, r, top, foot]) => t.y > foot && t.x < r && t.x + t.w > l && t.y - t.h < foot && t.y > top),
      )
      .map((t) => ({ y: t.y, draw: (pen) => (t.shaken > 0 ? this.trembling(pen, t) : pen.drawImage(t.cut, t.x, t.y - t.h, t.w, t.h)) }));
  }

  /** The crown swings, the trunk does not. */
  private trembling(pen: CanvasRenderingContext2D, t: Thing): void {
    const { cut } = t;
    const strength = (t.shaken / SHAKE) ** 2 * 1.6;
    const slices = 8;
    const tall = cut.height / slices;
    for (let i = 0; i < slices; i++) {
      const high = 1 - i / slices;
      const dx = snap(Math.sin(t.shaken * 38 + high) * strength * high * high);
      pen.drawImage(cut, 0, i * tall, cut.width, tall, t.x + dx, t.y - t.h + (i / slices) * t.h, t.w, t.h / slices);
    }
  }
}

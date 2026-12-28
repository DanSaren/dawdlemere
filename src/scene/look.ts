import ramps from '../assets/ramps.json';
import { ABILITIES } from '../game/content/abilities.ts';
import { type Item, KIND } from '../game/content/items.ts';
import type { State } from '../game/state.ts';
import { type Atlas, boxOf, isSprite, type Look, type SpriteName } from './atlas.ts';

export const itemTier = (level: number): number => Math.min(5, Math.ceil(level / 3));
export const itemSprite = (item: Pick<Item, 'kind' | 'level'>): SpriteName => sprite(`${item.kind}-${itemTier(item.level)}`);
export function sprite(name: string): SpriteName {
  if (!isSprite(name)) throw new Error(`No sprite "${name}"`);
  return name;
}
export const curioSprite = (monster: string): SpriteName => sprite(`curio-${monster}`);
export const abilitySprite = (id: keyof typeof ABILITIES): SpriteName => sprite(ABILITIES[id].icon);

const POSES = ['hero-down', 'hero-up', 'hero-side'] as const;
export type Way = 'down' | 'up' | 'left' | 'right';
type Drawn = ReturnType<Atlas['recolour']>;

/** Someone in a hood: the hero in the colours of their armour, or a villager in their own. */
export class Figure {
  private drawn: Drawn;
  private readonly atlas: Atlas;

  constructor(atlas: Atlas, hood?: readonly number[], tunic?: readonly number[]) {
    this.atlas = atlas;
    this.drawn = Figure.dye(atlas, hood, tunic);
  }

  dress(hood?: readonly number[], tunic?: readonly number[]): void {
    this.drawn = Figure.dye(this.atlas, hood, tunic);
  }

  private static dye(atlas: Atlas, hood?: readonly number[], tunic?: readonly number[]): Drawn {
    const swap = new Map<number, number>();
    ramps.hood.forEach((c, i) => hood && swap.set(c, hood[i] as number));
    ramps.tunic.forEach((c, i) => tunic && swap.set(c, tunic[i] as number));
    return atlas.recolour(POSES, swap);
  }

  draw(pen: CanvasRenderingContext2D, x: number, y: number, way: Way, look: Look = {}): void {
    const name = way === 'down' ? 'hero-down' : way === 'up' ? 'hero-up' : 'hero-side';
    this.atlas.draw(
      pen,
      name,
      x,
      y,
      { ...look, flip: way === 'left' },
      look.tint ? undefined : this.drawn.source,
      look.tint ? boxOf(name) : this.drawn.boxes.get(name),
    );
  }
}

const dye = (item?: Item): readonly number[] | undefined => (item ? ramps.metals[itemTier(item.level) - 1] : undefined);
export const heroKey = (s: State): string => `${s.gear.hood?.level ?? 0}/${s.gear.tunic?.level ?? 0}`;
/** Plain cloth until better is worn: the first tunic keeps its violet. */
export const heroColours = (s: State): [readonly number[] | undefined, readonly number[] | undefined] => [
  dye(s.gear.hood),
  (s.gear.tunic?.level ?? 0) > 1 ? dye(s.gear.tunic) : undefined,
];
export const clothOf = (n: number): readonly number[] => ramps.cloth[n % ramps.cloth.length] as number[];

/** The weapon in hand. The icon points to the upper right; its grip is the lower left corner. */
export function drawHeld(
  atlas: Atlas,
  pen: CanvasRenderingContext2D,
  name: SpriteName,
  x: number,
  y: number,
  angle: number,
  flip: boolean,
): void {
  pen.save();
  pen.translate(Math.round(x), Math.round(y));
  if (flip) pen.scale(-1, 1);
  pen.rotate(angle);
  atlas.draw(pen, name, 6, 2);
  pen.restore();
}

export const isWeapon = (item: Item): boolean => KIND[item.kind].slot === 'weapon';

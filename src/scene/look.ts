import ramps from '../assets/ramps.json';
import wardrobe from '../assets/wardrobe.json';
import { type AbilityId, abilityOf } from '../game/content/abilities.ts';
import type { Kind } from '../game/content/items.ts';
import { type Item, KIND } from '../game/content/items.ts';
import type { ToolId } from '../game/content/materials.ts';
import type { State } from '../game/state.ts';
import { type Atlas, type Box, isSprite, type Look, type PoseName, recolour, type Source, type SpriteName, sheet } from './atlas.ts';

export const itemSprite = (item: Pick<Item, 'kind' | 'tier'>): SpriteName => sprite(`${item.kind}-${item.tier + 1}`);
export const toolSprite = (id: ToolId, tier: number): SpriteName => sprite(`tool-${id}-${tier + 1}`);
export function sprite(name: string): SpriteName {
  if (!isSprite(name)) throw new Error(`No sprite "${name}"`);
  return name;
}
export const curioSprite = (monster: string): SpriteName => sprite(`curio-${monster}`);
/** The sign of a spell; -1 is the spark. */
export const spellSprite = (tier: number): SpriteName => sprite(`cast-${tier + 1}`);
export const abilitySprite = (id: AbilityId, arm?: Kind): SpriteName => sprite(abilityOf(id, arm).icon);

export type Way = 'down' | 'up' | 'left' | 'right';

/** One kind of thing for each part of the body, and the colours it is dyed in. */
export type Wear = Partial<Record<WearSlot, readonly [look: string, dye?: readonly number[] | undefined]>>;
type WearSlot = 'head' | 'body' | 'hands' | 'feet' | 'cloak' | 'shield' | 'amulet';
const NAKED: Wear = { head: ['none'], body: ['shirt'], hands: ['bare'], feet: ['bare'] };
const WALKS: readonly PoseName[] = ['hero-down', 'hero-up', 'hero-side'];

/**
 * Somebody in clothes. Each piece of gear is painted for every pose; here they
 * are dyed and laid over each other once, whenever something else is put on.
 * What moves on the screen is then one picture, whatever it is made of.
 */
export class Figure {
  private source: Source;
  private readonly atlas: Atlas;
  private readonly poses: readonly PoseName[];

  /** Villagers only ever walk; the hero can do everything. */
  constructor(atlas: Atlas, wear: Wear = {}, poses: readonly PoseName[] = WALKS) {
    this.atlas = atlas;
    this.poses = poses;
    this.source = this.put(wear);
  }

  dress(wear: Wear): void {
    this.atlas.drop(this.source);
    this.source = this.put(wear);
  }

  /** Somebody who will not be drawn again. */
  leave(): void {
    this.atlas.drop(this.source);
  }

  private put(wear: Wear): Source {
    const { image, index } = this.atlas.wardrobe;
    const [w, h] = index.size;
    const names = Object.keys(index.poses) as PoseName[];
    const wide = Math.max(...this.poses.map((p) => index.poses[p]));
    const boxes = new Map<PoseName | SpriteName, Box>();
    this.poses.forEach((p, row) => {
      boxes.set(p, [0, row * h, w, h, index.poses[p]]);
    });
    const pen = sheet(wide * w, this.poses.length * h);
    const worn: Wear = { ...NAKED, ...wear };
    for (const { slot, looks } of index.layers) {
      const [look, dye] = worn[slot as WearSlot] ?? [];
      const places = look === undefined ? undefined : looks[look];
      if (!places) continue;
      const swap = new Map(dye && ramps.dye.map((c, i) => [c, dye[i] as number] as const));
      const dyed = new Map<number, HTMLCanvasElement>();
      let at = 0;
      for (const name of names) {
        const row = this.poses.indexOf(name);
        for (let frame = 0; frame < index.poses[name]; frame++) {
          const place = places[at++];
          if (row < 0 || !place) continue;
          const [n, x, y] = place;
          const piece = dyed.get(n) ?? recolour(image, index.boxes[n] as Box, swap);
          dyed.set(n, piece);
          pen.drawImage(piece, frame * w + x, row * h + y);
        }
      }
    }
    return this.atlas.source(pen.canvas, boxes);
  }

  draw(pen: CanvasRenderingContext2D, name: PoseName, x: number, y: number, look: Look = {}): void {
    this.atlas.draw(pen, name, x, y + 1, look, this.source);
  }
  cast(pen: CanvasRenderingContext2D, name: PoseName, x: number, y: number, lie: readonly [number, number], look: Look = {}): void {
    this.atlas.cast(pen, name, x, y + 1, lie, look, this.source);
  }
}
export const ALL_POSES = Object.keys(wardrobe.poses) as PoseName[];
export const poseOf = (way: Way): PoseName => (way === 'down' ? 'hero-down' : way === 'up' ? 'hero-up' : 'hero-side');

const dye = (item: Item): readonly number[] | undefined => ramps.metals[item.tier];
/** What the hero has on, for everyone to see. The very first tunic keeps its violet. */
export function heroWear({ gear }: State): Wear {
  const { head, body, hands, feet, cloak, shield, amulet } = gear;
  const plain = body?.kind === 'tunic' && !body.tier && !body.rarity;
  return {
    ...(head ? { head: [head.kind, dye(head)] } : {}),
    ...(body ? { body: [body.kind, plain ? undefined : dye(body)] } : {}),
    ...(hands ? { hands: ['gloves', dye(hands)] } : {}),
    ...(feet ? { feet: ['boots', dye(feet)] } : {}),
    ...(cloak ? { cloak: ['cloak', dye(cloak)] } : {}),
    ...(shield ? { shield: ['shield', dye(shield)] } : {}),
    ...(amulet ? { amulet: ['amulet', dye(amulet)] } : {}),
  };
}
const SHOWN = ['head', 'body', 'hands', 'feet', 'cloak', 'shield', 'amulet'] as const;
export const heroKey = ({ gear }: State): string =>
  SHOWN.map((s) => (gear[s] ? `${gear[s].kind}${gear[s].tier}${gear[s].rarity}` : '')).join('/');
export const clothOf = (n: number): readonly number[] => ramps.cloth[n % ramps.cloth.length] as number[];

export const isWeapon = (item: Item): boolean => KIND[item.kind].slot === 'weapon';

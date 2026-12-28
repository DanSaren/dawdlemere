import raw from '../assets/rooms.json';
import { DUNGEON } from '../game/content/world.ts';
import type { Task } from '../game/state.ts';
import { loadImage } from './atlas.ts';

type Point = [number, number];
export interface Room {
  readonly look: string;
  readonly hero: Point;
  readonly monsters: Point[];
  readonly tufts: Point[];
  readonly pots: Point[];
  readonly secrets: Point[];
  readonly work: Partial<Record<'wood' | 'mine' | 'fish' | 'smith' | 'cook', [number, number, 'up' | 'down' | 'left' | 'right'][]>>;
  readonly plots: Point[];
  readonly glints: Point[];
}
export const ROOMS = raw as unknown as Record<string, Room>;
export const ROOM_W = 240;
export const ROOM_H = 160;

const pictures = import.meta.glob<string>('../assets/rooms/*.png', { eager: true, query: '?url', import: 'default' });
const loaded = new Map<string, Promise<HTMLImageElement>>();

/** Keeps only the last few pictures, so that a long session does not collect them all. */
export function roomPicture(name: string): Promise<HTMLImageElement> {
  const known = loaded.get(name);
  if (known) return known;
  if (loaded.size > 5) loaded.delete(loaded.keys().next().value as string);
  const picture = loadImage(pictures[`../assets/rooms/${name}.png`] as string);
  loaded.set(name, picture);
  return picture;
}

export function roomFor(task: Task, step: number): string {
  if (task.kind === 'field') return `field-${task.field + 1}`;
  if (task.kind === 'dungeon') return `${DUNGEON[step] === 'boss' ? 'lair' : 'hall'}-${task.region + 1}`;
  if (task.kind === 'job' && (task.job === 'wood' || task.job === 'mine' || task.job === 'fish')) return `work-${task.tier + 1}`;
  return 'workshop';
}

import raw from '../assets/rooms.json';
import { JOBS } from '../game/content/materials.ts';
import { regionOfTier } from '../game/content/tiers.ts';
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
  readonly work: Partial<
    Record<'wood' | 'mine' | 'fish' | 'rune' | 'smith' | 'cook' | 'brew' | 'farm', [number, number, 'up' | 'down' | 'left' | 'right'][]>
  >;
  readonly plots: Point[];
  readonly glints: Point[];
  /** What the ground is, eight units to a letter: g grass, p path, w water, h high, f floor. */
  readonly ground: string[];
  /** What stands there already, from back to front: its left side, and where it touches the ground. */
  readonly things: (readonly [name: string, left: number, foot: number])[];
  readonly ripples: (readonly [x: number, y: number, length: number])[];
  readonly lights: (readonly [x: number, y: number, size: number])[];
  readonly steam: Point[];
}
export const ROOMS = raw as unknown as Record<string, Room>;
export const groundAt = (room: Room, x: number, y: number): string => room.ground[Math.floor(y / 8)]?.[Math.floor(x / 8)] ?? 'x';
export const ROOM_W = 240;
export const ROOM_H = 160;

const pictures = import.meta.glob<string>('../assets/rooms/*.png', { eager: true, query: '?url', import: 'default' });
const loaded = new Map<string, Promise<HTMLImageElement>>();

/** The picture of a place as an address, for use in the page. */
export const roomUrl = (name: string): string => pictures[`../assets/rooms/${name}.png`] as string;

/** Keeps only the last few pictures, so that a long session does not collect them all. */
export function roomPicture(name: string): Promise<HTMLImageElement> {
  const known = loaded.get(name);
  if (known) return known;
  if (loaded.size > 5) loaded.delete(loaded.keys().next().value as string);
  const picture = loadImage(roomUrl(name));
  loaded.set(name, picture);
  return picture;
}

export function roomFor(task: Task, step: number): string {
  if (task.kind === 'field') return `field-${task.field + 1}`;
  if (task.kind === 'dungeon') return `${DUNGEON[step] === 'boss' ? 'lair' : 'hall'}-${task.region + 1}`;
  if (task.kind === 'job' && task.job === 'tend') return 'farm';
  if (task.kind === 'job' && !JOBS[task.job].needs) return `work-${regionOfTier(task.tier) + 1}`;
  return 'workshop';
}

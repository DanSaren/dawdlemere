/** Paints all rooms, on as many processor cores as there are. */
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { FINE, Surface } from '../surface.ts';
import { DECOR } from './decor.ts';
import { ROOMS } from './maps.ts';
import { HEIGHT, paintRoom, type Spots, WIDTH } from './paint.ts';

export interface Painted {
  readonly name: string;
  readonly picture: Surface;
  readonly spots: Spots;
}
type Message = { name: string; data: Uint32Array; spots: Spots };
const names = Object.keys(ROOMS);

if (!isMainThread)
  parentPort?.on('message', (n: number) => {
    const name = names[n] as string;
    // The seed is the place in the list, so every room looks the same whoever paints it.
    const { picture, spots } = paintRoom(ROOMS[name] as (typeof ROOMS)[string], n + 1, DECOR[name]);
    parentPort?.postMessage({ name, data: picture.data, spots } satisfies Message);
  });

export async function paintRooms(): Promise<Painted[]> {
  const done = new Map<string, Painted>();
  let next = 0;
  const hire = (): Promise<void> =>
    new Promise((finished, failed) => {
      const worker = new Worker(new URL(import.meta.url));
      const more = (): void => {
        if (next < names.length) worker.postMessage(next++);
        else void worker.terminate().then(() => finished());
      };
      worker.on('error', failed);
      worker.on('message', ({ name, data, spots }: Message) => {
        const picture = new Surface(WIDTH, HEIGHT, FINE);
        picture.data.set(data);
        done.set(name, { name, picture, spots });
        more();
      });
      more();
    });
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, hire));
  return names.map((name) => done.get(name) as Painted);
}

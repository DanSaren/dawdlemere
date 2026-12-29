import { newState, SAVE_VERSION, type State } from '../game/state.ts';

/** Saves of the first edition lie under other names. They do not fit this world, and are left alone. */
const KEY = 'dawdlemere-save-2';
const SPARE = 'dawdlemere-save-2-spare';
const FIRST_EDITION = 'dawdlemere-save';
const MARK = 'dawdlemere2:';
const OLD_MARK = 'dawdlemere1:';

const RENAMED = { spin: 'quick', ember: 'strong', mend: 'breath', starfall: 'finale' } as const;

/** Fills in whatever an older save did not know about yet. */
function complete(raw: unknown): State {
  if (typeof raw !== 'object' || raw === null || !('xp' in raw) || !('version' in raw)) throw new Error('This is not a Dawdlemere save');
  const save = raw as Partial<State>;
  if ((save.version as number) > SAVE_VERSION) throw new Error('This save comes from a newer version of the game');
  if ((save.version as number) < 2) throw new Error('This save is from the first edition, which was another world');
  // Abilities used to have names of their own; now they are places at the belt, filled by whatever is in hand.
  for (const book of [save.auto, save.cooldowns] as (Record<string, unknown> | undefined)[])
    for (const [old, now] of Object.entries(RENAMED))
      if (book && old in book) {
        book[now] ??= book[old];
        delete book[old];
      }
  const fresh = newState();
  const merged = { ...fresh, ...save } as State;
  for (const key of ['xp', 'tools', 'auto', 'counts', 'options', 'wisp', 'act'] as const)
    Object.assign(merged, { [key]: { ...fresh[key], ...(save[key] as object | undefined) } });
  for (const key of ['kills', 'bosses', 'elites', 'curios'] as const) merged[key] = fresh[key].map((zero, i) => merged[key][i] ?? zero);
  merged.patches = fresh.patches.map((bare, i) => merged.patches[i] ?? bare);
  const bad = [merged.gold, merged.time, merged.hp, merged.earned, ...Object.values(merged.xp)].some(
    (n) => typeof n !== 'number' || !Number.isFinite(n),
  );
  if (bad) throw new Error('This save is damaged');
  merged.version = SAVE_VERSION;
  return merged;
}

/**
 * Companions remember a friend. Everything else starts anew, because levels,
 * gear and gold of the first edition would skip most of this one.
 */
export function veteran(): string[] {
  try {
    const old = JSON.parse(localStorage.getItem(FIRST_EDITION) ?? 'null') as { pets?: string[]; time?: number } | null;
    if (!old) return [];
    return Array.isArray(old.pets) && old.pets.length ? old.pets : (old.time ?? 0) > 1800 ? ['pet-sprout'] : [];
  } catch {
    return [];
  }
}

const read = (key: string): State | null => {
  try {
    const text = localStorage.getItem(key);
    return text ? complete(JSON.parse(text)) : null;
  } catch {
    return null;
  }
};

export const loadSave = (): State | null => read(KEY) ?? read(SPARE);

export function writeSave(state: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** An older copy, in case the newest one is ever cut off halfway. */
export function writeSpare(state: State): void {
  try {
    localStorage.setItem(SPARE, JSON.stringify(state));
  } catch {
    // The main save matters more.
  }
}

export function clearSave(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(SPARE);
}

/** Two windows must not write over each other: the newest one plays, the older one is told to stop. */
export function claimGame(stop: () => void): void {
  if (!('BroadcastChannel' in window)) return;
  const channel = new BroadcastChannel('dawdlemere');
  channel.onmessage = () => {
    channel.close();
    stop();
  };
  channel.postMessage('mine');
}

/** The save as one line of text, to carry between machines. */
export function exportSave(state: State): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return MARK + btoa(text);
}

export function importSave(text: string): State {
  const clean = text.trim();
  if (clean.startsWith(OLD_MARK)) throw new Error('This save is from the first edition, which was another world');
  if (!clean.startsWith(MARK)) throw new Error('This is not a Dawdlemere save');
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(clean.slice(MARK.length)), (c) => c.charCodeAt(0))));
  } catch {
    throw new Error('This save is damaged');
  }
  return complete(json);
}

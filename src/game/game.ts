import { ABILITIES, type AbilityId } from './content/abilities.ts';
import { type Item, KIND, type Slot } from './content/items.ts';
import { TIER_LEVEL } from './content/materials.ts';
import { JOBS } from './content/materials.ts';
import { DUNGEON, FIELDS, type Field, FIELDS_PER_REGION, REGIONS, regionOf } from './content/world.ts';
import { type Derived, derive } from './derive.ts';
import type { GameEvent, Listener } from './events.ts';
import { type BuffId, newAct, type State, type Task } from './state.ts';
import { fight, meet } from './systems/combat.ts';
import { drift } from './systems/finds.ts';
import { earn } from './systems/growth.ts';
import { lootChest, melt } from './systems/loot.ts';
import { missing, work, workTime } from './systems/work.ts';
import { whole } from '../core/rng.ts';

/** The game moves in steps of a tenth of a second, whether it is being watched or catching up. */
export const TICK = 0.1;
const CHEST_TIME = 2.2;

/**
 * The whole game without a screen: a state, a clock you turn yourself, and
 * commands. It never looks at the real time and never touches the page.
 */
export class Game {
  readonly state: State;
  /** While catching up, nobody is looking: no wisps drift by. */
  watched = true;
  private cache: Derived | null = null;
  private readonly listeners = new Set<Listener>();

  constructor(state: State) {
    this.state = state;
  }

  get derived(): Derived {
    this.cache ??= derive(this.state);
    return this.cache;
  }

  /** To be called after anything that changes what `derive` looks at. */
  changed(): void {
    this.cache = null;
  }

  on(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: GameEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  // ---- What is open

  fieldOpen(field: number): boolean {
    if (field === 0) return true;
    if (field % FIELDS_PER_REGION === 0) return this.regionOpen(regionOf(field));
    return this.regionOpen(regionOf(field)) && (this.state.kills[field - 1] as number) >= (FIELDS[field - 1] as Field).clear;
  }

  regionOpen(region: number): boolean {
    return region === 0 || (this.state.bosses[region - 1] as number) > 0;
  }

  dungeonOpen(region: number): boolean {
    const last = region * FIELDS_PER_REGION + FIELDS_PER_REGION - 1;
    return this.regionOpen(region) && (this.state.kills[last] as number) >= (FIELDS[last] as Field).clear;
  }

  /** Why a task cannot be done now, or null when it can. */
  refusal(task: Task): string | null {
    if (task.kind === 'field') return this.fieldOpen(task.field) ? null : 'The way there is not open yet';
    if (task.kind === 'dungeon') return this.dungeonOpen(task.region) ? null : `Needs the ${REGIONS[task.region]?.dungeon.key}`;
    const skill = task.kind === 'forge' ? 'smith' : JOBS[task.job].skill;
    const need = TIER_LEVEL[task.tier] as number;
    if (this.derived.levels[skill] < need) return `Needs level ${need}`;
    if (!this.regionOpen(task.tier)) return `Found in ${REGIONS[task.tier]?.name}`;
    const lacks = missing(this, task);
    return lacks && `Needs ${lacks}`;
  }

  // ---- Commands

  setTask(task: Task): boolean {
    if (this.refusal(task)) return false;
    const { state } = this;
    state.task = task;
    if (task.kind === 'field' || (task.kind === 'job' && !JOBS[task.job].needs)) state.last = task;
    const { met } = state.act;
    state.act = { ...newAct(), met };
    this.stroll();
    this.emit({ type: 'task' });
    return true;
  }

  wear(item: Item): void {
    const { bag, gear } = this.state;
    const at = bag.indexOf(item);
    if (at < 0) return;
    const slot = KIND[item.kind].slot;
    const old = gear[slot];
    if (old) bag[at] = old;
    else bag.splice(at, 1);
    gear[slot] = item;
    this.changed();
    this.state.hp = Math.min(this.state.hp, this.derived.maxHp);
  }

  takeOff(slot: Slot): void {
    const item = this.state.gear[slot];
    if (!item) return;
    delete this.state.gear[slot];
    this.state.bag.push(item);
    this.changed();
  }

  meltDown(items: readonly Item[]): void {
    const { bag } = this.state;
    for (const item of items) {
      const at = bag.indexOf(item);
      if (at < 0 || item.locked) continue;
      bag.splice(at, 1);
      melt(this, item);
    }
  }

  ready(id: AbilityId): number {
    return 1 - Math.max(0, this.state.cooldowns[id] ?? 0) / (ABILITIES[id].cooldown * this.derived.cooldown);
  }

  // ---- Time

  tick(dt = TICK): void {
    const { state } = this;
    const { act, buffs, cooldowns } = state;
    state.time += dt;
    earn(this, this.derived.rate * dt);
    for (const id in buffs) {
      const left = (buffs[id as BuffId] as number) - dt;
      if (left > 0) buffs[id as BuffId] = left;
      else {
        delete buffs[id as BuffId];
        this.changed();
      }
    }
    for (const id in cooldowns) if ((cooldowns[id as AbilityId] as number) > 0) (cooldowns[id as AbilityId] as number) -= dt;
    if (act.shield > 0) act.shield -= dt;
    if (act.chew > 0) act.chew -= dt;
    if (this.watched) drift(this, dt);
    this.mend(dt);

    if (act.phase === 'fight') {
      fight(this, dt);
      if (act.phase === 'fight' && !act.foe) this.onward();
    } else if (act.phase === 'work') work(this, dt);
    else {
      act.left -= dt;
      if (act.left <= 0) this.arrive();
    }
  }

  private mend(dt: number): void {
    const { state, derived } = this;
    if (state.hp >= derived.maxHp) return;
    const pace = state.act.phase === 'fight' ? 1 : state.act.phase === 'down' ? 0 : 5;
    state.hp = Math.min(derived.maxHp, state.hp + derived.maxHp * (0.004 + 0.0001 * derived.levels.vigor) * pace * dt);
  }

  private stroll(): void {
    const { act } = this.state;
    act.phase = 'walk';
    act.foe = null;
    act.left = act.total = this.derived.walk;
  }

  /** The hero has reached what the task is about. */
  private arrive(): void {
    const { state } = this;
    const { act, task } = state;
    if (act.phase === 'down') {
      state.hp = this.derived.maxHp;
      if (task.kind === 'dungeon') this.setTask(state.last);
      else this.stroll();
      return;
    }
    if (act.phase === 'open') {
      this.openChest((task as Extract<Task, { kind: 'dungeon' }>).region);
      act.step++;
      this.stroll();
      return;
    }
    if (task.kind === 'field') meet(this, task.field, false);
    else if (task.kind === 'dungeon') {
      const step = DUNGEON[act.step];
      const first = task.region * FIELDS_PER_REGION;
      if (step === 'boss') meet(this, first + FIELDS_PER_REGION - 1, true);
      else if (step === 'foe') meet(this, whole(state, first, first + FIELDS_PER_REGION - 1), false);
      else {
        act.phase = 'open';
        act.left = act.total = CHEST_TIME;
      }
    } else {
      act.phase = 'work';
      act.left = act.total = workTime(this, task);
      this.emit({ type: 'work' });
    }
  }

  /** A foe has fallen: on to the next, or out of the dungeon. */
  private onward(): void {
    const { state } = this;
    const { act, task } = state;
    if (task.kind === 'dungeon' && ++act.step >= DUNGEON.length) this.setTask(state.options.repeat ? task : state.last);
    else this.stroll();
  }

  private openChest(region: number): void {
    const { treasure } = (REGIONS[region] as (typeof REGIONS)[number]).dungeon;
    this.emit({ type: 'chest', region });
    if (this.state.treasures.includes(treasure)) lootChest(this, region * FIELDS_PER_REGION + 3, 'chest');
    else {
      this.state.treasures.push(treasure);
      this.changed();
      this.emit({ type: 'treasure', id: treasure });
    }
  }
}

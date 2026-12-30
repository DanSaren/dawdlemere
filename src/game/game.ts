import { whole } from '../core/rng.ts';
import { type Ability, type AbilityId, abilityOf } from './content/abilities.ts';
import { type Item, KIND, type Slot } from './content/items.ts';
import { JOBS } from './content/materials.ts';
import type { SongId } from './content/secrets.ts';
import { SKILLS } from './content/skills.ts';
import { levelOf, regionOfTier } from './content/tiers.ts';
import { DUNGEON, FIELDS, FIELDS_PER_REGION, type Field, REGIONS, regionOf } from './content/world.ts';
import { canWear, type Derived, derive } from './derive.ts';
import type { GameEvent, Listener } from './events.ts';
import { type BuffId, newAct, type State, type Task } from './state.ts';
import { packed } from './systems/bags.ts';
import { fight, meet } from './systems/combat.ts';
import { idle, witness } from './systems/deeds.ts';
import { farmTick } from './systems/farm.ts';
import { drift } from './systems/finds.ts';
import { earn } from './systems/growth.ts';
import { lootChest, salvage } from './systems/loot.ts';
import { potionTick } from './systems/magic.ts';
import { missing, work, workTime } from './systems/work.ts';

/** The game moves in steps of a tenth of a second, whoever turns the clock. */
export const TICK = 0.1;
const CHEST_TIME = 2.2;

/**
 * The whole game without a screen: a state, a clock you turn yourself, and
 * commands. It never looks at the real time and never touches the page.
 */
export class Game {
  readonly state: State;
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
    witness(this, event);
    for (const listener of this.listeners) listener(event);
    if (event.type !== 'bag') packed(this);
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

  /** The furthest field the hero can go to. */
  get furthest(): number {
    let field = 0;
    while (field + 1 < FIELDS.length && this.fieldOpen(field + 1)) field++;
    return field;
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
    const need = levelOf(task.tier);
    if (this.derived.levels[skill] < need) return `Needs ${SKILLS[skill].name} ${need}`;
    if (!this.regionOpen(regionOfTier(task.tier))) return `Found in ${REGIONS[regionOfTier(task.tier)]?.name}`;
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

  wear(item: Item): boolean {
    const { bag, gear } = this.state;
    const at = bag.indexOf(item);
    if (at < 0 || !canWear(this.derived.levels, item)) return false;
    const slot = KIND[item.kind].slot;
    const old = gear[slot];
    if (old) bag[at] = old;
    else bag.splice(at, 1);
    gear[slot] = item;
    this.changed();
    this.state.hp = Math.min(this.state.hp, this.derived.maxHp);
    this.emit({ type: 'dressed' });
    return true;
  }

  takeOff(slot: Slot): void {
    const item = this.state.gear[slot];
    if (!item) return;
    delete this.state.gear[slot];
    this.state.bag.push(item);
    this.changed();
    this.emit({ type: 'dressed' });
  }

  /** Takes pieces from the bag apart. What was marked to keep stays. */
  salvage(items: readonly Item[]): void {
    const { bag } = this.state;
    for (const item of items) {
      const at = bag.indexOf(item);
      if (at < 0 || item.locked) continue;
      bag.splice(at, 1);
      salvage(this, item);
    }
  }

  /** What an ability is right now: that depends on what is in the hand. */
  ability(id: AbilityId): Ability {
    return abilityOf(id, this.state.gear.weapon?.kind);
  }
  cooldown(id: AbilityId): number {
    const { spell, cooldown } = this.ability(id);
    return cooldown * this.derived.cooldown * (spell && this.derived.perks.has('archmage') ? 0.5 : 1);
  }
  ready(id: AbilityId): number {
    return 1 - Math.max(0, this.state.cooldowns[id] ?? 0) / this.cooldown(id);
  }

  /** Somebody is there and wants something. */
  touch(): void {
    this.state.marks.still = 0;
  }

  // ---- Time

  tick(dt = TICK): void {
    const { state } = this;
    const { act, buffs, cooldowns, rests } = state;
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
    for (const id in rests) if ((rests[id as SongId] as number) > 0) (rests[id as SongId] as number) -= dt;
    if (state.phoenix > 0) state.phoenix -= dt;
    if (act.shield > 0) act.shield -= dt;
    if (act.chew > 0) act.chew -= dt;
    if (act.vein > 0) act.vein -= dt;
    drift(this, dt);
    idle(this, dt);
    farmTick(this, dt);
    potionTick(this, dt);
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
    const rest = (derived.perks.has('sleepless') ? 15 : 5) * (derived.talents.has('walkitoff') ? 2 : 1);
    const pace = state.act.phase === 'fight' ? 1 : state.act.phase === 'down' ? 0 : rest;
    state.hp = Math.min(derived.maxHp, state.hp + derived.maxHp * derived.regrow * pace * dt);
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
      if (task.kind !== 'dungeon') this.stroll();
      else if (!act.risen && this.derived.talents.has('wherewasi')) {
        act.risen = true;
        this.stroll();
        this.emit({ type: 'boon', id: 'wherewasi', gold: 0 });
      } else this.setTask(state.last);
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
    if (this.state.treasures.includes(treasure)) lootChest(this, region * 2 + 1, 'chest');
    else {
      this.state.treasures.push(treasure);
      this.changed();
      this.emit({ type: 'treasure', id: treasure });
    }
  }
}

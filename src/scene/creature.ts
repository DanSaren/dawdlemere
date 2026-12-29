/** Everything that lives in a room and is not the hero: how it stands about, fights, takes a blow and goes. */
import type { Foe } from '../game/state.ts';
import type { Atlas, Look, SpriteName } from './atlas.ts';
import { sprite } from './look.ts';
import { type Body, clamp, easeInOut, easeOut, gait, overshoot, Spring } from './motion.ts';

type Point = readonly [x: number, y: number];
/** How long a blow takes to show once it is coming, and how long to step back from. */
const AIM = 0.34;
const REACH = 0.34;
const HEAVY = 0.9;
const FALL = 0.36;
/** How near somebody gets before they are in each other's way. */
const ROOMY = 26;
/** Painted facing the other way than all the others. */
const LEFTWARD = /thornhog$/;

/** What a creature knows of the world around it. */
export interface Around {
  readonly hero: Point;
  readonly others: readonly Creature[];
  /** The fight it is in, and how close it has to be to bite. */
  readonly fight: { readonly foe: Foe; readonly contact: number } | null;
  /** The hero is on the way to this one, and will stop this far from it. */
  readonly wanted: number | null;
}

/**
 * Moves by speed, not by place: it sets off, runs, slows down and turns like
 * anything with a weight. The game decides when it is close enough to bite, and
 * it runs just fast enough to be there by then.
 */
export class Creature {
  x: number;
  y: number;
  readonly home: Point;
  /** Seconds until it is back; 0 while it is there. */
  away = 0;
  flash = 0;
  name: SpriteName;
  /** Beaten already, although the last spell may still be on its way. */
  doomed = false;
  private readonly id: string;
  private t = Math.random() * 20;
  private vx = 0;
  private vy = 0;
  private born = 1;
  private falling = 0;
  private lunge = 0;
  private leap: Point = [0, 0];
  private hop = 0;
  private shoved = 0;
  private goal: Point;
  private rest = Math.random() * 3;
  private side = Math.random() < 0.5 ? 1 : -1;
  private face = this.side;
  private readonly knock = new Spring(230, 13);
  private readonly squash = new Spring(420, 13);

  constructor(id: string, home: Point) {
    this.id = id;
    this.home = home;
    this.goal = home;
    [this.x, this.y] = home;
    this.name = sprite(id);
  }

  /** There, and not about to go: somebody one can pick a fight with. */
  get there(): boolean {
    return this.away <= 0 && !this.doomed;
  }
  get visible(): boolean {
    return this.away <= 0 || this.falling > 0;
  }
  elite(yes: boolean): void {
    this.name = sprite(yes ? `elite-${this.id}` : this.id);
  }
  /** Steps out of a cloud of dust, a little too large at first. */
  arrive(): void {
    this.away = this.falling = this.born = this.vx = this.vy = this.lunge = this.shoved = 0;
    this.doomed = false;
    [this.x, this.y] = this.home;
    this.goal = this.home;
    this.elite(false);
  }
  /** Has seen the hero, and is not pleased. */
  notice(): void {
    this.hop = 0.36;
    this.rest = 0;
  }
  struck(from: number, hard: boolean): void {
    this.flash = 0.08;
    this.knock.push(Math.sign(this.x - from || 1) * (hard ? 150 : 80));
    this.squash.push(hard ? -5.4 : -3);
  }
  /** Washed back a good way. */
  shove(from: number): void {
    this.shoved = 0.32;
    this.vx = (Math.sign(this.x - from) || 1) * 190;
  }
  /** Its own blow has just landed: whatever was left of the way, it is there now. */
  strike(heavy: boolean, [hx, hy]: Point, touch: number): void {
    const side = Math.sign(this.x - hx) || 1;
    const [dx, dy] = [hx + side * touch - this.x, hy - this.y];
    const far = Math.hypot(dx, dy);
    const most = heavy ? 34 : 26;
    const share = far > most ? most / far : 1;
    this.leap = [dx * share - side * (heavy ? 5 : 2), dy * share];
    this.lunge = REACH;
    this.squash.push(heavy ? 4 : 2);
  }
  /** Goes down: thrown back, turned over, gone. Then it is away for a while. */
  fall(away: number): void {
    this.falling = FALL;
    this.away = away;
  }

  /** Turns its speed towards a place, brakes in time, and gets there. */
  private steer(to: Point, most: number, grip: number, dt: number): void {
    const [dx, dy] = [to[0] - this.x, to[1] - this.y];
    const far = Math.hypot(dx, dy);
    const pace = Math.min(most, far * 7);
    const k = Math.min(1, dt * grip);
    this.vx += ((far > 0.2 ? (dx / far) * pace : 0) - this.vx) * k;
    this.vy += ((far > 0.2 ? (dy / far) * pace : 0) - this.vy) * k;
  }
  /** Gives way to whoever else is standing here. */
  private yieldTo([x, y]: Point, much: number, dt: number): void {
    const [dx, dy] = [this.x - x, (this.y - y) * 1.5];
    const far = Math.hypot(dx, dy) || 1;
    if (far >= ROOMY) return;
    const push = (1 - far / ROOMY) * much * dt;
    this.vx += (dx / far) * push;
    this.vy += (dy / far) * push;
  }

  update(dt: number, { hero, others, fight, wanted }: Around): void {
    const speed = Math.hypot(this.vx, this.vy);
    // Quick feet when it runs.
    this.t += dt * (1 + Math.min(1.2, speed / 70));
    this.flash = Math.max(0, this.flash - dt);
    this.lunge = Math.max(0, this.lunge - dt);
    this.falling = Math.max(0, this.falling - dt);
    this.hop = Math.max(0, this.hop - dt);
    this.shoved = Math.max(0, this.shoved - dt);
    this.born = Math.min(1, this.born + dt / 0.36);
    this.knock.update(dt);
    this.squash.update(dt);
    this.face += (this.side - this.face) * Math.min(1, dt * 16);
    if (this.away > 0) return;

    if (this.shoved > 0 || this.doomed || (fight?.foe.stun ?? 0) > 0) {
      // Sliding, stunned, or done for: nothing it could do about it.
      const drag = Math.exp(-dt * 6);
      this.vx *= drag;
      this.vy *= drag;
    } else if (fight) {
      this.side = Math.sign(hero[0] - this.x) || this.side;
      const { reach } = fight.foe;
      const by = -this.side * fight.contact;
      const at: Point = [hero[0] + by + Math.sin(this.t * 0.9) * 1.6, hero[1] - 0.5 + Math.sin(this.t * 0.63) * 1.2];
      const left = Math.hypot(at[0] - this.x, at[1] - this.y);
      this.steer(at, reach > 0 ? Math.min(230, Math.max(46, (left / Math.max(0.12, reach)) * 1.35)) : 170, 9, dt);
    } else if (wanted !== null && Math.hypot(hero[0] - this.x, hero[1] - this.y) < 84) {
      // Somebody is coming. It turns round, and goes to meet them.
      this.side = Math.sign(hero[0] - this.x) || this.side;
      const far = Math.abs(hero[0] - this.x);
      this.steer([far > wanted ? hero[0] - this.side * wanted : this.x, hero[1] - 0.5], this.hop > 0 ? 0 : 34, 6, dt);
    } else this.potter(dt);

    if (!fight && !this.doomed) {
      for (const o of others) if (o !== this && o.visible) this.yieldTo([o.x, o.y], 260, dt);
      if (wanted === null) this.yieldTo(hero, 340, dt);
    }
    this.x = clamp(this.x + this.vx * dt, 10, 230);
    this.y = clamp(this.y + this.vy * dt, 26, 156);
  }

  /** Left alone, it goes a few steps, has a look around, and goes a few steps back. */
  private potter(dt: number): void {
    this.rest -= dt;
    if (this.rest > 0) return this.steer([this.x, this.y], 0, 5, dt);
    const [dx, dy] = [this.goal[0] - this.x, this.goal[1] - this.y];
    if (Math.hypot(dx, dy) < 1.5 || this.rest < -5) {
      this.rest = 1 + Math.random() * 3.6;
      this.goal = [this.home[0] + (Math.random() - 0.5) * 30, this.home[1] + (Math.random() - 0.5) * 12];
      return;
    }
    if (Math.abs(dx) > 2) this.side = Math.sign(dx);
    this.steer(this.goal, 17, 4, dt);
  }

  /** Where and how it is drawn right now. */
  private body(live: Foe | null, still: boolean): { x: number; dy: number; look: Look } {
    const asleep = (live?.stun ?? 0) > 0;
    const b: Body = asleep
      ? { dx: 0, dy: 0, wide: 1.04, tall: 0.95 + Math.sin(this.t * 2) * 0.012, sway: (h) => Math.sin(this.t * 2.6) * 1.8 * h }
      : gait(this.id, { t: this.t, going: clamp(Math.hypot(this.vx, this.vy) / 26), awake: live !== null });
    // Leans the way it runs.
    let [x, tall, wide, lean] = [this.x + b.dx + this.knock.x, b.tall, b.wide, clamp(this.vx / 60, -1.6, 1.6) * 1.7];
    if (live && !asleep) {
      // Leans back before it strikes, so that nobody can say there was no warning.
      if (live.windup > 0) {
        const k = easeInOut(1 - live.windup / Math.max(HEAVY, live.windup));
        const shiver = still ? 0 : Math.sin(this.t * 55) * 0.7 * k;
        x += -this.side * 5 * k + shiver;
        lean = -this.side * 3.6 * k;
        tall *= 1 + 0.09 * k;
        wide *= 1 - 0.05 * k;
      } else if (live.reach <= 0 && live.swing < AIM && live.swing > 0) {
        const k = easeInOut(1 - live.swing / AIM);
        x -= this.side * 3.4 * k;
        lean = -this.side * 1.6 * k;
        tall *= 1 - 0.07 * k;
        wide *= 1 + 0.05 * k;
      }
    }
    let lift = 0;
    if (this.lunge > 0) {
      const back = 1 - easeOut(1 - this.lunge / REACH);
      x += this.leap[0] * back;
      lift += this.leap[1] * back;
      lean += this.side * 2.6 * back;
    }
    const push = Math.max(-0.4, Math.min(0.4, this.squash.x * 1));
    tall *= 1 + push * 0.9;
    wide *= 1 - push * 0.7;
    let turn = 0;
    let dy = b.dy + lift - Math.sin((this.hop / 0.36) * Math.PI) * 7;
    let alpha = 1;
    if (this.falling > 0) {
      const t = 1 - this.falling / FALL;
      x -= this.side * 15 * easeOut(t);
      dy -= Math.sin(t * Math.PI) * 9;
      turn = -this.side * t * 1.5;
      alpha = 1 - clamp((t - 0.6) / 0.4);
    } else if (this.born < 1) {
      const grown = 0.3 + 0.7 * overshoot(this.born);
      tall *= grown;
      wide *= 2 - grown < 1 ? 2 - grown : 0.7 + 0.3 * this.born;
    }
    // Turning round takes a moment, and is seen from the side for part of it.
    wide *= 0.6 + 0.4 * Math.min(1, Math.abs(this.face));
    const sway = b.sway || lean ? (h: number): number => (b.sway?.(h) ?? 0) + lean * h : undefined;
    return {
      x,
      dy,
      look: {
        tall,
        wide,
        turn,
        alpha,
        ...(turn ? {} : { sway }),
        flip: !live?.boss && this.face > 0 !== LEFTWARD.test(this.id),
        ...(this.flash > 0 ? { tint: 'white' as const } : {}),
      },
    };
  }
  cast(pen: CanvasRenderingContext2D, atlas: Atlas, lie: readonly [number, number], live: Foe | null): void {
    const { x, dy, look } = this.body(live, true);
    const { tall = 1, wide = 1, flip = false, alpha = 1 } = look;
    // Whatever hovers throws its shadow further off.
    atlas.cast(pen, this.name, x - dy * lie[0], this.y - dy * lie[1], lie, { tall, wide, flip, alpha: alpha * 0.36 });
  }
  /** Draws it, and returns where its middle is. */
  draw(pen: CanvasRenderingContext2D, atlas: Atlas, live: Foe | null, still: boolean): number {
    const { x, dy, look } = this.body(live, still);
    atlas.draw(pen, this.name, x, this.y + dy, look);
    return x;
  }
}

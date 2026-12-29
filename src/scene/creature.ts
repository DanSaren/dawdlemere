/** Everything that lives in a room and is not the hero: how it stands about, fights, takes a blow and goes. */
import type { Foe } from '../game/state.ts';
import type { Atlas, Look, SpriteName } from './atlas.ts';
import { sprite } from './look.ts';
import { type Body, clamp, easeInOut, easeOut, gait, overshoot, Spring } from './motion.ts';

/** How long a blow takes to show once it is coming, and how long to step back from. */
const AIM = 0.32;
const REACH = 0.3;
const HEAVY = 0.9;
const FALL = 0.34;
/** Painted facing the other way than all the others. */
const LEFTWARD = /thornhog$/;

export class Creature {
  x: number;
  y: number;
  readonly home: readonly [number, number];
  /** Seconds until it is back; 0 while it is there. */
  away = 0;
  flash = 0;
  name: SpriteName;
  private readonly id: string;
  private t = Math.random() * 20;
  private born = 1;
  private falling = 0;
  private lunge = 0;
  private hard = false;
  private going = 0;
  private coming = 0;
  private shoved = 0;
  private pushed = 1;
  private goal: readonly [number, number];
  private rest = Math.random() * 3;
  private side = Math.random() < 0.5 ? 1 : -1;
  private readonly knock = new Spring(230, 13);
  private readonly squash = new Spring(420, 13);

  constructor(id: string, home: readonly [number, number]) {
    this.id = id;
    this.home = home;
    this.goal = home;
    [this.x, this.y] = home;
    this.name = sprite(id);
  }

  get there(): boolean {
    return this.away <= 0;
  }
  elite(yes: boolean): void {
    this.name = sprite(yes ? `elite-${this.id}` : this.id);
  }
  /** Steps out of a cloud of dust, a little too large at first. */
  arrive(): void {
    this.away = 0;
    this.falling = 0;
    this.born = 0;
    [this.x, this.y] = this.home;
    this.goal = this.home;
    this.elite(false);
  }
  struck(from: number, hard: boolean): void {
    this.flash = 0.08;
    this.knock.push(Math.sign(this.x - from || 1) * (hard ? 150 : 80));
    this.squash.push(hard ? -5.4 : -3);
  }
  /** Comes closer, to be at a point in so many seconds. */
  approach(x: number, y: number, left: number, dt: number): void {
    if (this.shoved > 1) return;
    const [dx, dy] = [x - this.x, y - this.y];
    if (Math.hypot(dx, dy) < 0.3) return;
    // Never at a leap, even when the game says it is there already.
    const share = Math.min(1, dt / Math.max(dt, left), (190 * dt) / Math.hypot(dx, dy));
    this.x += dx * share;
    this.y += dy * share;
    this.coming = 0.15;
  }
  /** Washed back a good way. */
  shove(from: number): void {
    this.shoved = 26;
    this.pushed = Math.sign(this.x - from) || 1;
  }
  /** Its own blow has just landed. */
  strike(heavy: boolean): void {
    this.lunge = REACH;
    this.hard = heavy;
    this.squash.push(heavy ? 4 : 2);
  }
  /** Goes down: thrown back, turned over, gone. Then it is away for a while. */
  fall(away: number): void {
    this.falling = FALL;
    this.away = away;
  }

  update(dt: number, fighting: boolean, hero: number): void {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.lunge = Math.max(0, this.lunge - dt);
    this.falling = Math.max(0, this.falling - dt);
    this.born = Math.min(1, this.born + dt / 0.32);
    this.knock.update(dt);
    this.squash.update(dt);
    if (fighting) {
      this.side = Math.sign(hero - this.x) || this.side;
      this.coming = Math.max(0, this.coming - dt);
      this.going += ((this.coming > 0 ? 1 : 0) - this.going) * Math.min(1, dt * 8);
      if (this.shoved > 0.5) {
        const step = this.shoved * Math.min(1, dt * 9);
        this.x = Math.max(12, Math.min(228, this.x + this.pushed * step));
        this.shoved -= step;
      }
      return;
    }
    // Left alone, it potters: a few steps, a look around, a few steps back.
    const [dx, dy] = [this.goal[0] - this.x, this.goal[1] - this.y];
    const far = Math.hypot(dx, dy);
    if (this.rest > 0) {
      this.rest -= dt;
      this.going += (0 - this.going) * Math.min(1, dt * 6);
      if (this.rest <= 0) this.goal = [this.home[0] + (Math.random() - 0.5) * 24, this.home[1] + (Math.random() - 0.5) * 9];
    } else if (far < 0.8) this.rest = 1 + Math.random() * 4;
    else {
      this.going += (1 - this.going) * Math.min(1, dt * 6);
      const pace = Math.min(far, 13 * this.going * dt);
      this.x += (dx / far) * pace;
      this.y += (dy / far) * pace;
      if (Math.abs(dx) > 1) this.side = Math.sign(dx);
    }
  }

  /** Where and how it is drawn right now. */
  private body(live: Foe | null, still: boolean): { x: number; dy: number; look: Look } {
    const asleep = (live?.stun ?? 0) > 0;
    const b: Body = asleep
      ? { dx: 0, dy: 0, wide: 1.04, tall: 0.95 + Math.sin(this.t * 2) * 0.012, sway: (h) => Math.sin(this.t * 2.6) * 1.8 * h }
      : gait(this.id, { t: this.t, going: this.going, awake: live !== null });
    let [x, tall, wide, lean] = [this.x + b.dx + this.knock.x, b.tall, b.wide, 0];
    if (live && !asleep) {
      // Leans back before it strikes, so that nobody can say there was no warning.
      if (live.windup > 0) {
        const k = easeInOut(1 - live.windup / Math.max(HEAVY, live.windup));
        const shiver = still ? 0 : Math.sin(this.t * 55) * 0.7 * k;
        x += -this.side * 5 * k + shiver;
        lean = -this.side * 3.6 * k;
        tall *= 1 + 0.09 * k;
        wide *= 1 - 0.05 * k;
      } else if (live.swing < AIM && live.swing > 0) {
        const k = easeInOut(1 - live.swing / AIM);
        x -= this.side * 3.4 * k;
        lean = -this.side * 1.6 * k;
        tall *= 1 - 0.07 * k;
        wide *= 1 + 0.05 * k;
      }
    }
    if (this.lunge > 0) {
      const back = 1 - easeOut(1 - this.lunge / REACH);
      x += this.side * (this.hard ? 13 : 8.5) * back;
      lean += this.side * 2.6 * back;
    }
    const push = Math.max(-0.4, Math.min(0.4, this.squash.x * 1));
    tall *= 1 + push * 0.9;
    wide *= 1 - push * 0.7;
    let turn = 0;
    let dy = b.dy;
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
        flip: !live?.boss && this.side > 0 !== LEFTWARD.test(this.id),
        ...(this.flash > 0 ? { tint: 'white' as const } : {}),
      },
    };
  }
  get visible(): boolean {
    return this.away <= 0 || this.falling > 0;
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

/**
 * The hero on stage: walking, working, fighting. Every frame of the body is a
 * drawing; the tool is put into its hand, turned the way the arm goes.
 */
import type { Kind } from '../game/content/items.ts';
import { TOOL_IDS, TOOLS, type ToolId } from '../game/content/materials.ts';
import { isMage } from '../game/derive.ts';
import type { Game } from '../game/game.ts';
import { type Atlas, FINE, type Look, type PoseName, type SpriteName, snap } from './atlas.ts';
import type { Effects } from './effects.ts';
import { HANDS } from './light.ts';
import { ALL_POSES, Figure, heroKey, heroWear, itemSprite, poseOf, toolSprite, type Way } from './look.ts';
import { type Cue, clamp, easeInOut, Player, Spring } from './motion.ts';
import { GLOWS } from './spells.ts';
import type { Wildlife } from './wildlife.ts';

type Point = readonly [x: number, y: number];
const JOBS_AS: Partial<Record<string, string>> = {
  wood: 'chop',
  mine: 'mine',
  tend: 'reap',
  smelt: 'hammer',
  forge: 'hammer',
  cook: 'pan',
  brew: 'stir',
  rune: 'call',
};
/** How each weapon is used: the ways take turns. For each way, the frames of winding up and of striking. */
const WAYS: Readonly<Record<string, { wind: readonly [number, number]; hit: readonly [number, number, number] }>> = {
  slash: { wind: [0, 1], hit: [2, 3, 4] },
  upcut: { wind: [0, 1], hit: [2, 3, 4] },
  thrust: { wind: [0, 1], hit: [2, 3, 4] },
  mine: { wind: [1, 2], hit: [3, 4, 6] },
  cast: { wind: [2, 3], hit: [4, 5, 6] },
};
const FENCING: Partial<Record<Kind, readonly string[]>> = {
  sword: ['slash', 'upcut'],
  dagger: ['thrust', 'slash', 'upcut'],
  spear: ['thrust', 'thrust', 'slash'],
  axe: ['mine', 'slash'],
  hammer: ['mine', 'slash'],
  staff: ['cast'],
};
const WIND = 0.28;
/** A spell takes longer to gather than a blade to lift. */
const GATHER = 0.6;
const STRIKE = [0.05, 0.13, 0.13] as const;
/** Where a hand grips a tool, from the middle of its picture. */
const GRIP: Point = [-4.6, 4.6];
/** A staff is held in the middle, and its end is on the ground. */
const STAFF_GRIP: Point = [-1.4, 1.4];
const STAFF_TIP = 10.5;

const toolOf = (job: string): ToolId | undefined =>
  TOOL_IDS.find((t) => (TOOLS[t].jobs as readonly string[]).includes(job === 'forge' ? 'smelt' : job));

/** A special move: which drawing when, and where the hero is meanwhile, measured from where they stand. */
export interface Stunt {
  readonly life: number;
  readonly act: (t: number) => readonly [act: string, frame: number];
  readonly path: (t: number) => readonly [dx: number, dy: number];
  readonly hidden?: (t: number) => boolean;
  /** Looking the other way. */
  readonly turned?: (t: number) => boolean;
  /** With nothing in the hand. */
  readonly bare?: (t: number) => boolean;
}

export class Performer {
  x = 120;
  y = 100;
  way: Way = 'down';
  moving = false;
  /** Holding something up, for this long. */
  pose = 0;
  held: SpriteName = 'spark';
  /** Spinning, for this long. */
  turn = 0;
  flash = 0;
  /** Told when a tool lands, so that whatever it hits can answer. */
  struck: (job: string, cue: Cue) => void = () => {};

  private trick: Stunt | null = null;
  private tricked = 0;
  private walked = 0;
  private pace = 0;
  private dust = 0;
  private time = 0;
  private readonly bump = new Spring(300, 17);
  private readonly squash = new Spring(420, 17);
  private readonly player = new Player();
  private fishing: 'cast' | 'wait' | 'fight' | 'land' = 'cast';
  private line = 0;
  private striking = -1;
  private turnOf = 0;
  private dressed = '';

  readonly figure: Figure;
  private readonly atlas: Atlas;
  private readonly effects: Effects;
  private readonly wild: Wildlife;
  private readonly game: Game;

  constructor(atlas: Atlas, effects: Effects, wild: Wildlife, game: Game) {
    this.atlas = atlas;
    this.effects = effects;
    this.wild = wild;
    this.game = game;
    this.figure = new Figure(atlas, {}, ALL_POSES);
  }

  place(x: number, y: number): void {
    Object.assign(this, { x, y, way: 'down', pose: 0, moving: false, walked: 0 });
    this.fishing = 'cast';
    this.player.play('');
  }
  private get job(): string {
    const { task } = this.game.state;
    return task.kind === 'forge' ? 'forge' : task.kind === 'job' ? task.job : '';
  }
  get working(): boolean {
    return this.game.state.act.phase === 'work' && !this.moving;
  }
  private get side(): 1 | -1 {
    return this.way === 'left' ? -1 : 1;
  }

  // ---- What happens to the hero

  stunt(s: Stunt): void {
    this.trick = s;
    this.tricked = 0;
    this.striking = -1;
  }
  private get part(): number {
    return this.trick ? this.tricked / this.trick.life : 0;
  }
  strike(): void {
    // The special move goes first.
    if (this.trick && this.part < 0.8) return;
    this.striking = 0;
    this.bump.push(this.side * 95);
  }
  /** Lets a spell go. Returns where it leaves the staff. */
  release(): [number, number] {
    this.striking = 0;
    this.bump.push(-this.side * 55);
    return this.tip(HANDS.cast?.[4] ?? [7, -10, -40, 0], STAFF_TIP);
  }
  /** How far a spell has been gathered, from 0 to 1. */
  private get gathered(): number {
    const { act } = this.game.state;
    if (act.phase !== 'fight' || this.moving || this.striking >= 0 || !act.foe) return 0;
    return clamp(1 - act.swing / GATHER);
  }
  hurt(heavy: boolean): void {
    this.flash = 0.09;
    this.bump.push(-this.side * (heavy ? 190 : 85));
    this.squash.push(heavy ? -3.4 : -1.8);
  }
  lift(name: SpriteName): void {
    this.held = name;
    this.pose = 1.7;
    this.squash.push(2.4);
  }
  /** Something came out of the water. */
  landed(name: SpriteName, count: number): void {
    const [fx, fy] = this.float();
    this.fishing = 'land';
    this.player.play('land', true);
    this.effects.ring(fx, fy, 10, '#b3e5f0', 0.4);
    this.effects.toss(name, fx, fy, this.x - this.side * 15, this.y - 4, 0.6, count);
  }

  /** Walks on by some distance; the feet keep step with the ground. */
  walk(dx: number, dy: number, dt: number): void {
    const far = Math.hypot(dx, dy);
    this.pace = far / Math.max(0.001, dt);
    // In a hurry the strides get longer, not the feet faster than the eye.
    this.walked += far / Math.max(1, this.pace / 48);
    this.dust += far;
    if (this.dust > 13 && this.pace > 55) {
      this.dust = 0;
      this.wild.puff(this.x - dx * 2, this.y - 0.5, 1.3);
    }
  }

  update(dt: number): void {
    const { state } = this.game;
    const { act } = state;
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.turn = Math.max(0, this.turn - dt);
    this.pose = Math.max(0, this.pose - dt);
    if (this.trick) {
      this.tricked += dt;
      if (this.tricked >= this.trick.life || this.pose > 0) this.trick = null;
    }
    this.bump.update(dt);
    this.squash.update(dt);
    if (heroKey(state) !== this.dressed) {
      this.dressed = heroKey(state);
      this.figure.dress(heroWear(state));
    }
    if (this.striking >= 0) {
      this.striking += dt;
      if (this.striking > STRIKE[0] + STRIKE[1] + STRIKE[2]) {
        this.striking = -1;
        this.turnOf++;
      }
    }
    if (!this.working) {
      if (act.phase !== 'work') this.fishing = 'cast';
      if (act.phase !== 'fight') this.player.play('');
      return;
    }
    if (this.job === 'fish') return this.fish(dt);
    this.player.play(JOBS_AS[this.job] ?? '');
    this.player.update(dt, (cue) => this.struck(this.job, cue));
  }

  private fish(dt: number): void {
    const { act } = this.game.state;
    const bite = Math.min(1.3, act.total * 0.42);
    if (this.fishing === 'wait' && act.left < bite) {
      this.fishing = 'fight';
      const [x, y] = this.float();
      this.effects.ring(x, y, 9, '#eef4f2', 0.35);
    }
    this.player.play({ cast: 'cast', wait: 'wait', fight: 'fight', land: 'land' }[this.fishing]);
    this.line = Math.min(1, this.line + dt * 5);
    const round = this.player.update(dt, (cue) => {
      if (cue === 'cast') {
        this.line = 0;
        const [x, y] = this.float();
        this.effects.after(0.2, () => this.effects.ring(x, y, 7, '#b3e5f0', 0.5));
      }
      if (cue === 'pull') {
        const [x, y] = this.float();
        this.effects.chips(x, y, '#cdeaf0', 3);
      }
    });
    if (round && this.fishing === 'cast') this.fishing = 'wait';
    else if (round && this.fishing === 'land') this.fishing = 'cast';
    if (this.fishing === 'fight' && round && act.left > bite) this.fishing = 'wait';
  }

  /** Where the float lies: out from the bank, whichever way that is. */
  private float(): [number, number] {
    const tug = this.fishing === 'fight' ? Math.sin(this.time * 19) * 1.6 : 0;
    return [this.x + this.side * 25 + tug, this.y + 13 + (this.fishing === 'fight' ? 1 : Math.sin(this.time * 2.1) * 0.5)];
  }

  // ---- Drawing

  /** The drawing for this moment, and which hand the tool is in. */
  private now(): { name: PoseName; frame: number; act?: string } {
    const { state } = this.game;
    if (this.pose > 0) return { name: 'hero-lift', frame: 0 };
    if (this.trick) {
      const [act, frame] = this.trick.act(this.part);
      return { name: `hero-${act}` as PoseName, frame, act };
    }
    if (this.turn > 0) {
      const way = (['down', 'side', 'up', 'side'] as const)[Math.floor(this.turn * 26) % 4] as 'down';
      return { name: `hero-${way}`, frame: 0 };
    }
    if (this.moving) {
      const stride = this.way === 'left' || this.way === 'right' ? 2 : 1.7;
      const name = poseOf(this.way);
      return { name, frame: 1 + (Math.floor(this.walked / stride) % 8) };
    }
    if (this.working && this.player.name) {
      const act = this.job === 'fish' ? 'fish' : this.player.name;
      return { name: `hero-${act}` as PoseName, frame: this.player.frame, ...(act === 'call' ? {} : { act }) };
    }
    if (state.act.phase === 'fight') {
      const ways = FENCING[state.gear.weapon?.kind ?? 'sword'] ?? ['slash'];
      const act = ways[this.turnOf % ways.length] as string;
      const { wind, hit } = WAYS[act] as (typeof WAYS)[string];
      if (this.striking >= 0) {
        const frame = this.striking < STRIKE[0] ? hit[0] : this.striking < STRIKE[0] + STRIKE[1] ? hit[1] : hit[2];
        return { name: `hero-${act}` as PoseName, frame, act };
      }
      const until = state.act.swing;
      const wait = act === 'cast' ? GATHER : WIND;
      if (until < wait) return { name: `hero-${act}` as PoseName, frame: until > wait * 0.6 ? wind[0] : wind[1], act };
      if (act === 'cast') return { name: 'hero-cast', frame: Math.floor(this.time * 2.2) % 2, act };
      return { name: 'hero-ready', frame: Math.floor(this.time * 2.6) % 2, act: 'ready' };
    }
    return { name: poseOf(this.way), frame: 0 };
  }

  private inHand(act: string): SpriteName | undefined {
    const { state } = this.game;
    if (act === 'pan') return 'held-pan';
    if (act === 'stir') return 'held-ladle';
    if (state.act.phase === 'fight') return state.gear.weapon ? itemSprite(state.gear.weapon) : undefined;
    const tool = toolOf(this.job);
    return tool && toolSprite(tool, state.tools[tool]);
  }

  private hold(
    pen: CanvasRenderingContext2D,
    name: SpriteName,
    [hx, hy, angle]: readonly [number, number, number, number],
    x: number,
    y: number,
    left = this.side < 0,
  ): void {
    const degrees = angle + 45;
    const image = this.atlas.turned(name, degrees);
    const k = FINE * this.atlas.size;
    const size = image.width / k;
    const a = (Math.round(degrees / 5) * 5 * Math.PI) / 180;
    const [u, v] = name.startsWith('staff-') ? STAFF_GRIP : GRIP;
    const [gx, gy] = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
    pen.save();
    pen.translate(snap(x), snap(y));
    if (left) pen.scale(-1, 1);
    pen.drawImage(image, snap(hx - gx - size / 2), snap(hy - gy - size / 2), size, size);
    pen.restore();
  }

  /** The end of the tool, in the room. */
  tip([hx, hy, angle]: readonly [number, number, number, number], length = 14): [number, number] {
    const a = (angle * Math.PI) / 180;
    return [this.x + this.side * (hx + Math.cos(a) * length), this.y + hy + Math.sin(a) * length];
  }

  cast(pen: CanvasRenderingContext2D, lie: readonly [number, number]): void {
    if (this.game.state.act.phase === 'down') return;
    if (this.trick?.hidden?.(this.part)) return;
    const { name, frame } = this.now();
    const [dx, dy] = this.trick?.path(this.part) ?? [0, 0];
    // In the air the shadow is somewhere else.
    const flip = this.side < 0 !== (this.trick?.turned?.(this.part) ?? false);
    this.figure.cast(pen, name, this.x + dx + this.bump.x - dy * lie[0], this.y - dy * lie[1], lie, { frame, flip });
  }

  draw(pen: CanvasRenderingContext2D): void {
    const { atlas, game } = this;
    const { act, gear } = game.state;
    if (act.phase === 'down') return this.lie(pen);
    const { name, frame, act: move } = this.now();
    const { trick, part } = this;
    if (trick?.hidden?.(part)) return;
    const [dx, dy] = trick?.path(part) ?? [0, 0];
    const [x, y] = [this.x + this.bump.x + dx, this.y + dy];
    const turned = trick?.turned?.(part) === true;
    const left = this.side < 0 !== turned;
    const breath = this.moving || this.working ? 0 : Math.sin(this.time * 2.4) * 0.008;
    const tall = 1 + this.squash.x * 0.1 + breath;
    const look: Look = { frame, flip: left, tall, wide: 2 - tall, ...(this.flash > 0 ? { tint: 'white' as const } : {}) };
    const hand = move ? HANDS[move]?.[frame] : undefined;
    const tool = move && !trick?.bare?.(part) ? this.inHand(move) : undefined;
    if (hand && tool && hand[3]) this.hold(pen, tool, hand, x, y, left);
    if (this.moving && gear.weapon && game.state.task.kind !== 'job' && game.state.task.kind !== 'forge')
      this.hold(
        pen,
        itemSprite(gear.weapon),
        [this.way === 'left' || this.way === 'right' ? -5 : 5, -6, this.way === 'left' || this.way === 'right' ? -112 : -118, 1],
        x,
        y,
      );
    this.figure.draw(pen, name, x, y, look);
    if (hand && tool && !hand[3]) this.hold(pen, tool, hand, x, y, left);
    if (move === 'cast' && hand && tool && isMage(game.state)) this.gather(pen, hand);
    else if (move && this.striking >= 0 && this.striking < 0.17) this.smear(pen, move, x, y);
    if (this.pose > 0) {
      const up = easeInOut((1.7 - this.pose) * 5);
      atlas.draw(pen, this.held, x, y - 18 - up * 3 - Math.sin(this.time * 5) * 0.5, { plain: true });
    }
    if (act.shield > 0 && isMage(game.state)) this.bubble(pen, x, y);
    else if (act.shield > 0) atlas.draw(pen, gear.shield ? itemSprite(gear.shield) : 'skill-guard', x + (left ? -8 : 8), y - 1);
    if (this.working && this.job === 'fish' && hand) this.drawLine(pen, hand);
  }

  /** A ward: round, and not quite there. */
  private bubble(pen: CanvasRenderingContext2D, x: number, y: number): void {
    const left = this.game.state.act.shield;
    const r = 19 + Math.sin(this.time * 9) * 0.6 + clamp(left * 4 - 3.6) * 5;
    const [cx, cy] = [snap(x), snap(y - 13)];
    pen.globalAlpha = Math.min(1, left * 5);
    pen.fillStyle = 'rgba(98,174,224,.24)';
    pen.beginPath();
    pen.arc(cx, cy, r, 0, Math.PI * 2);
    pen.fill();
    for (const [colour, width, less] of [
      ['#3f74c0', 1.5, 0],
      ['#b3e5f0', 0.75, 1],
    ] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.beginPath();
      pen.arc(cx, cy, r - less, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.strokeStyle = '#ffffff';
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.arc(cx, cy, r - 4, Math.PI * 1.08, Math.PI * 1.36);
    pen.stroke();
    pen.lineWidth = 1;
    pen.globalAlpha = 1;
  }

  /** Light that collects at the end of the staff, and goes with the spell. */
  private gather(pen: CanvasRenderingContext2D, hand: readonly [number, number, number, number]): void {
    const [light, dark] = GLOWS[(this.game.derived.spell ?? -1) + 1] as (typeof GLOWS)[number];
    const [x, y] = this.tip(hand, STAFF_TIP);
    const g = this.gathered;
    const flash = this.striking >= 0 ? clamp(1 - this.striking / 0.14) : 0;
    const r = 1.2 + easeInOut(g) * 3 + flash * 3 + Math.sin(this.time * 7) * 0.3;
    pen.fillStyle = dark;
    pen.globalAlpha = 0.35 + g * 0.2;
    pen.beginPath();
    pen.arc(snap(x), snap(y), r * 1.6, 0, Math.PI * 2);
    pen.fill();
    pen.globalAlpha = 1;
    pen.fillStyle = light;
    pen.beginPath();
    pen.arc(snap(x), snap(y), r * 0.85, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#ffffff';
    pen.fillRect(snap(x - r * 0.3), snap(y - r * 0.45), snap(Math.max(0.5, r * 0.45)), snap(Math.max(0.5, r * 0.45)));
    // Motes are drawn in from all around while it grows.
    if (g > 0)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + this.time * 2;
        const d = ((1 - ((this.time * 1.9 + i * 0.31) % 1)) * 11 + 2) * (0.6 + g * 0.4);
        pen.fillStyle = i % 2 ? light : dark;
        pen.fillRect(snap(x + Math.cos(a) * d), snap(y + Math.sin(a) * d), 1, 1);
      }
  }

  /** Signs that turn on the ground around whoever is casting. */
  circle(pen: CanvasRenderingContext2D): void {
    const g = easeInOut(this.gathered);
    if (g <= 0 || this.game.derived.spell === null) return;
    const [light, dark] = GLOWS[this.game.derived.spell + 1] as (typeof GLOWS)[number];
    const [wide, tall] = [14 * (0.6 + g * 0.4), 5.4 * (0.6 + g * 0.4)];
    const [x, y] = [snap(this.x), snap(this.y - 0.5)];
    pen.globalAlpha = g * 0.8;
    pen.strokeStyle = dark;
    pen.lineWidth = 1;
    pen.beginPath();
    pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
    pen.stroke();
    pen.strokeStyle = light;
    pen.lineWidth = 0.5;
    pen.beginPath();
    pen.ellipse(x, y, wide - 2.5, tall - 1.2, 0, 0, Math.PI * 2);
    pen.stroke();
    pen.lineWidth = 1;
    pen.fillStyle = light;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + this.time * 1.4;
      const [mx, my] = [snap(x + Math.cos(a) * wide), snap(y + Math.sin(a) * tall)];
      pen.fillRect(mx - 0.5, my - (i % 2 ? 1.5 : 1), 1, i % 2 ? 2.5 : 1.5);
      if (i % 2) pen.fillRect(mx - 1, my - 0.5, 2, 0.5);
    }
    pen.globalAlpha = 1;
  }

  /** The air the blade has just gone through. */
  private smear(pen: CanvasRenderingContext2D, move: string, x: number, y: number): void {
    const { wind, hit } = WAYS[move] as (typeof WAYS)[string];
    const [from, to] = [HANDS[move]?.[wind[1]], HANDS[move]?.[hit[1]]];
    if (!from || !to) return;
    const t = clamp(this.striking / 0.17);
    pen.save();
    pen.translate(snap(x), snap(y));
    if (this.side < 0) pen.scale(-1, 1);
    if (move === 'thrust') {
      pen.fillStyle = `rgba(255,253,240,${0.7 * (1 - t)})`;
      for (const [dy, long] of [
        [-1.5, 9],
        [0, 14],
        [1.5, 8],
      ] as const)
        pen.fillRect(snap(to[0] + 6 + t * 7), snap(to[1] + dy), long * (1 - t), 0.5);
      pen.restore();
      return;
    }
    // A sickle of light from where the blade was to where it is, thin at the tail.
    const up = move === 'upcut';
    const [a0, a1] = [((up ? 118 : -128) * Math.PI) / 180, (to[2] * Math.PI) / 180];
    const [cx, cy, r] = [3, -9, 18];
    const tail = a0 + (a1 - a0) * easeInOut(t * 1.1);
    for (const [out, thick, colour] of [
      [0, 5.5, `rgba(205,234,240,${0.55 * (1 - t)})`],
      [-0.8, 3, `rgba(255,253,240,${0.95 * (1 - t)})`],
    ] as const) {
      pen.fillStyle = colour;
      pen.beginPath();
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const a = tail + ((a1 - tail) * i) / steps;
        pen.lineTo(cx + Math.cos(a) * (r + out), cy + Math.sin(a) * (r + out) * 0.86);
      }
      for (let i = steps; i >= 0; i--) {
        const a = tail + ((a1 - tail) * i) / steps;
        const w = thick * Math.sin((i / steps) * Math.PI * 0.62);
        pen.lineTo(cx + Math.cos(a) * (r + out - w), cy + Math.sin(a) * (r + out - w) * 0.86);
      }
      pen.fill();
    }
    pen.restore();
  }

  private lie(pen: CanvasRenderingContext2D): void {
    const { act } = this.game.state;
    // Down with a bump, then flat on the back, then a try at getting up.
    const gone = act.total - act.left;
    const fall = clamp(gone / 0.35);
    const rise = clamp((0.7 - act.left) / 0.7);
    const angle = (Math.PI / 2) * (fall * fall) * (1 - easeInOut(rise));
    const hop = gone < 0.35 ? Math.sin(fall * Math.PI) * 7 : gone < 0.55 ? Math.sin(((gone - 0.35) / 0.2) * Math.PI) * 1.6 : 0;
    const breath = 1 + Math.sin(this.time * 2) * 0.02;
    this.figure.draw(pen, 'hero-down', this.x, this.y + 5 * (angle / (Math.PI / 2)) - hop, { turn: angle, wide: breath });
    if (gone < 0.5 || rise > 0) return;
    for (let s = 0; s < 3; s++) {
      const a = this.time * 3.4 + s * 2.1;
      this.atlas.draw(pen, 'spark', this.x + 9 + Math.cos(a) * 8, this.y - 6 + Math.sin(a) * 2.6, {
        plain: true,
        wide: 0.6,
        tall: 0.6,
        alpha: 0.6 + Math.sin(a) * 0.35,
      });
    }
  }

  private drawLine(pen: CanvasRenderingContext2D, hand: readonly [number, number, number, number]): void {
    const [tx, ty] = this.tip(hand, 15);
    const [fx, fy] = this.float();
    const out = easeInOut(this.line);
    const flying = this.fishing === 'cast' && this.player.frame !== 0 && this.player.frame !== 3;
    if (flying) return;
    const arc = this.fishing === 'cast' ? Math.sin(out * Math.PI) * 14 : 0;
    const [ex, ey] = this.fishing === 'cast' ? [tx + (fx - tx) * out, ty + (fy - ty) * out - arc] : [fx, fy];
    // Slack while nothing happens, a straight line when something does.
    const slack = this.fishing === 'fight' ? 0 : 7;
    pen.strokeStyle = 'rgba(255,253,240,.75)';
    pen.lineWidth = 0.5;
    pen.beginPath();
    pen.moveTo(tx, ty);
    pen.quadraticCurveTo((tx + ex) / 2, (ty + ey) / 2 + slack, ex, ey);
    pen.stroke();
    pen.lineWidth = 1;
    if (this.fishing === 'land') return;
    const dip = this.fishing === 'fight' ? 1 : 0;
    pen.fillStyle = '#fffdf0';
    pen.fillRect(snap(ex - 1), snap(ey - 1.5 + dip), 2, 1);
    pen.fillStyle = '#d2383c';
    pen.fillRect(snap(ex - 1), snap(ey - 0.5 + dip), 2, dip ? 0.5 : 1);
    pen.fillStyle = 'rgba(226,250,255,.6)';
    pen.fillRect(snap(ex - 2.5), snap(ey + 1), 5, 0.5);
  }
}

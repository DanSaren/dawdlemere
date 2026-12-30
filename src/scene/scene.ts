import { type AbilityId, ARTS, type Arm } from '../game/content/abilities.ts';
import { RUMOURS, type Spot, spotIn } from '../game/content/secrets.ts';
import { TALENTS } from '../game/content/talents.ts';
import { BUILDINGS, type Building } from '../game/content/village.ts';
import { FIELDS, type Field, REGIONS, type Region } from '../game/content/world.ts';
import { isMage } from '../game/derive.ts';
import type { GameEvent } from '../game/events.ts';
import type { Game } from '../game/game.ts';
import type { Foe } from '../game/state.ts';
import { jab } from '../game/systems/combat.ts';
import { type Gesture, gesture } from '../game/systems/deeds.ts';
import { harvest } from '../game/systems/farm.ts';
import { catchWisp, cut, dig, openSpot } from '../game/systems/finds.ts';
import { Ambience } from './ambience.ts';
import { Arts } from './arts.ts';
import { type Atlas, FINE, halfAgain, isSprite, type SpriteName, setGrid, sheet, snap } from './atlas.ts';
import { Creature } from './creature.ts';
import { Effects } from './effects.ts';
import { Light, lieOf, shadeOf } from './light.ts';
import { abilitySprite, itemSprite, sprite, type Way } from './look.ts';
import { type Cue, easeInOut, Spring } from './motion.ts';
import { Performer } from './performer.ts';
import { groundAt, ROOM_H, ROOM_W, ROOMS, type Room, roomFor, roomPicture } from './rooms.ts';
import { Spells } from './spells.ts';
import { type Space, Stage } from './stage.ts';
import { type Drawable, VillageView } from './village.ts';
import { Wildlife } from './wildlife.ts';

interface Growth {
  readonly kind: 'tuft' | 'pot';
  readonly x: number;
  readonly y: number;
  away: number;
}

const JOB_SPOT = {
  wood: 'wood',
  mine: 'mine',
  fish: 'fish',
  rune: 'rune',
  tend: 'farm',
  smelt: 'smith',
  cook: 'cook',
  brew: 'brew',
} as const;
/** Where the hen stands, and where the mere begins, in the picture of the village. */
const HEN = [88, 55] as const;
const SHORE = 143;
const CHIPS: Partial<Record<string, string>> = { wood: '#d6b07a', mine: '#dfe4e2', tend: '#7fb850' };
/** How long before the hero tries the next tree, rock or bed. */
const STAY: Partial<Record<string, number>> = { wood: 24, mine: 24, tend: 5 };
const WINDY = new Set(['meadow', 'forest', 'hills', 'marsh', 'snow']);
const BLADES: Partial<Record<string, string>> = { forest: '#9ba850', hills: '#e8a450', marsh: '#5ab8a0', snow: '#cdeaf0' };
const BOSS_SPOT = [126, 92] as const;
const CHEST_SPOT = [120, 86] as const;
const THROWN = 0.28;
/** For measuring up a place before anybody has turned up in it. */
const NOBODY: Foe = {
  field: 0,
  boss: false,
  elite: false,
  max: 1,
  hp: 1,
  swing: 0,
  blows: 0,
  windup: 0,
  reach: 0,
  stun: 0,
  burn: 0,
  burnPower: 0,
};

/**
 * Draws what the game says is happening. It keeps its own small life, such as
 * where the hero stands and which grass is cut, but decides nothing: the game
 * would go on exactly the same without it.
 */
export class Scene {
  /** Which place to show: wherever the hero is, or the village. */
  showing: 'hero' | 'village' = 'hero';
  calm = false;
  /** Called with a line for the player when something in the picture is looked at. */
  say: (text: string) => void = () => {};
  /** Called when a building in the village is clicked. */
  visit: (building: string) => void = () => {};

  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private readonly atlas: Atlas;
  private readonly game: Game;
  private readonly effects: Effects;
  private readonly air = new Ambience();
  private readonly village: VillageView;
  private readonly light = new Light();
  private readonly wild = new Wildlife();
  private readonly stage = new Stage();
  private readonly hero: Performer;
  private readonly spells: Spells;
  private readonly arts: Arts;
  /** Where the hero has taken up position for this fight. */
  private post: readonly [number, number] | null = null;
  private reach = 0;
  /** Seconds since the first blow of a fight that the foe has not felt yet. */
  private unaware = 0;
  /** Seconds the hero still watches what the last blow did. */
  private settle = 0;
  private flight = 0;
  /** The same for the special move that is under way. */
  private landing = 0;
  private staged: CanvasImageSource | null = null;

  private name = '';
  private room: Room = ROOMS.village as Room;
  private picture: HTMLImageElement | null = null;
  private enlarged: { of: HTMLImageElement; canvas: HTMLCanvasElement } | null = null;
  private iris = 0;
  private opening = true;
  private wanted = '';

  private time = 0;
  private petAt = { x: 110, y: 104, left: false, pace: 0, hops: 0 };
  private readonly petBump = new Spring(300, 12);
  private herd: Creature[] = [];
  private target = 0;
  private growths: Growth[] = [];
  private chestOpen = 0;
  private shake = 0;
  private stabbed = 0;
  private lag = 0;
  /** A blow that matters stops the clock for a blink. */
  private hold = 0;
  private met = -1;
  private spot = 0;
  private arrived = false;
  private bench = 0;
  private strokes = 0;
  private wispAt = { x: 0, y: 0, from: 1 };
  private rumour = Math.floor(Math.random() * RUMOURS.length);
  private hens: { x: number; y: number; t: number }[] = [];

  constructor(canvas: HTMLCanvasElement, atlas: Atlas, game: Game) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
    this.atlas = atlas;
    this.resize(1);
    this.game = game;
    this.effects = new Effects(atlas);
    this.village = new VillageView(atlas);
    this.hero = new Performer(atlas, this.effects, this.wild, game);
    this.hero.struck = (job, cue) => this.landed(job, cue);
    this.spells = new Spells(atlas, this.effects);
    this.arts = new Arts(atlas, this.effects, this.hero);
    game.on((e) => this.hear(e));
  }

  /** Sets how many pixels of the canvas make one of the picture: one, or one and a half. All drawing stays in units. */
  resize(dots: 1 | 1.5): void {
    const [w, h] = [ROOM_W * FINE * dots, ROOM_H * FINE * dots];
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.pen.setTransform(FINE * dots, 0, 0, FINE * dots, 0, 0);
    this.pen.imageSmoothingEnabled = false;
    this.atlas.adapt(dots, shadeOf(this.room.look));
    this.light.enter(this.room, FINE * dots);
    this.staged = null;
    this.enlarged = null;
    setGrid(FINE * dots);
  }

  /** The picture of the room with its light on it, at the size it is shown in. */
  private backdrop(picture: HTMLImageElement): CanvasImageSource {
    if (this.enlarged?.of !== picture) {
      const pen = sheet(picture.naturalWidth, picture.naturalHeight);
      pen.drawImage(picture, 0, 0);
      pen.scale(FINE, FINE);
      this.light.bake(pen);
      const { canvas } = pen;
      this.enlarged = { of: picture, canvas: this.atlas.size === 1 ? canvas : halfAgain(canvas, canvas.width, canvas.height) };
    }
    return this.enlarged.canvas;
  }

  // ---- What the game reports

  private get foe(): Creature | undefined {
    return this.herd[this.target];
  }

  private hear(e: GameEvent): void {
    const { hero, effects, foe } = this;
    const { state } = this.game;
    if (e.type === 'caught' || e.type === 'level') {
      const at = this.showing === 'village' ? this.wispAt : hero;
      if (e.type === 'level') effects.ring(at.x, at.y - 8, 26, '#fdf2a6', 0.8);
      else effects.ring(at.x, at.y, 20, '#cdeaf0');
      if (e.type === 'level') return;
    }
    if (e.type === 'wisp' && e.shown) this.wispAt = { x: 0, y: 40 + Math.random() * 60, from: Math.random() < 0.5 ? 1 : -1 };
    if (this.showing === 'village' || !this.room) return;
    const chest = foe ? foe.y - this.height(foe) / 2 : 0;
    switch (e.type) {
      case 'swing':
        hero.strike();
        break;
      case 'cast': {
        const from = hero.release();
        if (!foe) break;
        const tall = this.height(foe);
        this.flight = this.spells.cast(e.spell, {
          from,
          to: () => [foe.x, foe.y - tall / 2],
          ground: foe.y,
          size: tall > 40 ? 1.7 : tall > 20 ? 1.3 : 1,
        });
        break;
      }
      case 'ability':
        this.perform(e.id);
        break;
      case 'hit': {
        if (!foe) break;
        const { x } = foe;
        // Magic is still in the air when the game already knows how it ends.
        const art = (ARTS as readonly string[]).includes(e.by);
        const wait = e.by === 'bomb' || e.by === 'bow' ? THROWN : art ? this.landing : e.by === 'blow' && isMage(state) ? this.flight : 0;
        effects.after(wait, () => {
          if (!foe.roused) this.alarm(foe);
          foe.struck(hero.x, e.lucky || e.by === 'bomb' || art);
          if (e.lucky && !this.calm) this.hold = 0.055;
          if (e.by === 'storm') this.lightning(x, chest);
          effects.number(e.amount, x, chest - 14, e.lucky ? 'gold' : e.by === 'click' ? 'green' : 'white');
          if ((e.by === 'blow' && !wait) || e.by === 'click')
            effects.spark(x + (Math.random() - 0.5) * 10, chest + (Math.random() - 0.5) * 8);
        });
        this.lag = wait;
        break;
      }
      case 'hurt':
        hero.hurt(e.heavy);
        if (foe) this.bite(foe, e.heavy);
        if (e.heavy) {
          this.shake = 0.35;
          if (!this.calm) this.hold = 0.07;
        }
        effects.number(e.amount, hero.x, hero.y - 30, 'red');
        break;
      case 'blocked':
        if (foe) this.bite(foe, e.heavy);
        effects.spark(hero.x + (hero.way === 'left' ? -9 : 9), hero.y - 10);
        effects.ring(hero.x, hero.y - 9, e.heavy ? 24 : 10, '#b3e5f0', 0.35);
        break;
      case 'heal':
        if (e.by === 'heart') effects.pop('skill-vigor', hero.x, hero.y - 20);
        else if (e.by === 'fairy') effects.ring(hero.x, hero.y - 9, 34, '#fcd6cc', 0.9);
        else if (e.by === 'meal') effects.number(e.amount, hero.x, hero.y - 26, 'green', true);
        break;
      case 'slain':
        if (foe) {
          // Beaten from this moment on, whatever is still in the air.
          foe.doomed = true;
          this.settle = this.lag + 0.12;
          effects.after(this.lag, () => {
            effects.after(0.22, () => effects.puff(foe.x, foe.y));
            if (e.boss)
              for (let i = 0; i < 6; i++)
                effects.after(i * 0.12, () => effects.puff(foe.x + (Math.random() - 0.5) * 46, foe.y - Math.random() * 40));
            for (let i = 0; i < (e.boss ? 7 : e.elite ? 5 : 2); i++) effects.after(i * 0.06, () => effects.pop('pip', foe.x, foe.y - 6));
            foe.fall(e.boss ? 1e9 : e.elite ? 7 : 4 + Math.random() * 3);
          });
          this.lag = 0;
        }
        break;
      case 'item':
        if (!e.melted) effects.pop(itemSprite(e.item), (foe ?? hero).x, (foe ?? hero).y - 8);
        break;
      case 'made':
        if (this.jobNow === 'fish') hero.landed(sprite(e.id), e.count);
        else effects.pop(sprite(e.id), hero.x + (hero.way === 'left' ? 17 : -17), hero.y - 8, e.count);
        break;
      case 'burnt':
        effects.puff(hero.x + (hero.way === 'left' ? -18 : 18), hero.y - 8);
        break;
      case 'curio':
        effects.pop(sprite(`curio-${(FIELDS[e.field] as Field).monster.id}`), hero.x, hero.y - 20);
        break;
      case 'chest':
        this.chestOpen = 1.6;
        break;
      case 'treasure':
        this.lift(abilitySprite(e.id));
        break;
      case 'region':
        effects.after(0.9, () => this.lift('bell'));
        break;
      case 'key':
        this.lift('key');
        break;
      case 'heartpiece':
        this.lift('piece');
        break;
      case 'spot':
        if (e.gives === 'bottle') this.lift('bottle');
        break;
      case 'trinket':
        effects.pop(sprite(`trinket-${e.id}`), hero.x, hero.y - 20);
        break;
      case 'boon':
        effects.pop(sprite(TALENTS[e.id].icon), hero.x, hero.y - 22);
        effects.ring(hero.x, hero.y - 9, e.id === 'vein' || e.id === 'nottoday' ? 34 : 20, '#f3cd4c', 0.6);
        break;
      case 'bag':
        this.lift(sprite(`bag-${e.id}`));
        break;
      case 'map':
        this.lift('map');
        break;
      case 'song':
        if (e.learnt) this.lift('pipe');
        else for (let i = 0; i < 3; i++) effects.after(i * 0.2, () => effects.ring(hero.x, hero.y - 10, 60, '#e4b8e8', 0.9));
        break;
      case 'met':
        if (e.elite) this.announce();
        break;
      case 'shrugged':
        effects.ring(hero.x, hero.y - 9, 34, '#f3cd4c', 0.9);
        break;
      case 'harvest':
        if (this.name === 'farm') effects.pop(sprite(`crop-${e.tier + 1}`), hero.x, hero.y - 16, e.count);
        break;
    }
  }

  /** Holds something up for everyone to see. */
  private lift(name: SpriteName): void {
    this.hero.lift(name);
    this.effects.ring(this.hero.x, this.hero.y - 28, 22, '#fdf2a6', 0.9);
  }

  /** Whether there is solid ground for two feet. */
  private dry(x: number, y: number): boolean {
    const firm = (u: number, v: number): boolean => 'gpf'.includes(groundAt(this.room, u, v));
    return firm(x - 8, y - 2) && firm(x + 8, y - 2) && firm(x, y - 9);
  }
  /** Close enough to touch, whoever it is. */
  private armsLength(foe: Foe | null): number {
    return foe?.boss ? 44 : foe?.elite ? 26 : 19;
  }
  private bite(c: Creature, heavy: boolean): void {
    const { hero } = this;
    c.roused = true;
    c.strike(heavy, [hero.x, hero.y], this.armsLength(this.game.state.act.foe) * 0.62);
  }
  /** The first blow has landed: now it knows about the hero, and says so. */
  private alarm(c: Creature): void {
    if (c.doomed || this.game.state.act.foe?.boss) {
      c.roused = true;
      return;
    }
    c.notice();
    this.effects.add(0.5, (pen, t) => {
      const [x, y] = [snap(c.x), snap(c.y - 27 - Math.min(1, t * 5) * 4)];
      pen.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
      pen.fillStyle = '#1c1726';
      pen.fillRect(x - 1.5, y - 7, 3, 9.5);
      pen.fillStyle = '#f3cd4c';
      pen.fillRect(x - 0.5, y - 6, 1, 4.5);
      pen.fillRect(x - 0.5, y + 0.5, 1, 1);
      pen.globalAlpha = 1;
    });
  }

  /** An elite takes the place of the one the hero was walking up to. */
  private announce(): void {
    const { foe, effects, game } = this;
    if (!foe || game.state.task.kind !== 'field') return;
    foe.elite(true);
    effects.puff(foe.x, foe.y);
    effects.ring(foe.x, foe.y - 14, 46, '#f3cd4c', 0.8);
    this.shake = 0.25;
  }
  private get jobNow(): string {
    const { task } = this.game.state;
    return task.kind === 'forge' ? 'forge' : task.kind === 'job' ? task.job : '';
  }

  /** A tool has met whatever it was meant for, and that answers. */
  private landed(job: string, cue: Cue): void {
    const { hero, effects, wild, stage } = this;
    const side = hero.way === 'left' ? -1 : 1;
    const [x, y] = [hero.x + side * 17, hero.y - 8];
    if (job === 'wood') {
      effects.chips(x, y, CHIPS.wood as string, 6);
      const crown = stage.shake(x, hero.y - 6);
      if (crown) wild.shake(crown[0], crown[1], 2 + Math.floor(Math.random() * 3));
    } else if (job === 'mine') {
      effects.chips(x, y, CHIPS.mine as string, 5);
      effects.spark(x, y);
    } else if (job === 'smelt' || job === 'forge') {
      effects.chips(hero.x + side * 20, y - 1, '#fdf2a6', cue === 'hit' ? 8 : 3);
      if (cue === 'hit') effects.spark(hero.x + side * 20, y);
    } else if (job === 'tend')
      effects.chips(
        hero.x + side * (cue === 'toss' ? 8 : 15),
        hero.y - (cue === 'toss' ? 14 : 3),
        CHIPS.tend as string,
        cue === 'toss' ? 4 : 6,
      );
    else if (job === 'cook' && cue === 'toss') {
      const [px, py] = [hero.x + side * 18, hero.y - 13];
      effects.add(0.5, (pen, t) => {
        const high = Math.sin(t * Math.PI) * 17;
        pen.save();
        pen.translate(snap(px), snap(py - high));
        pen.scale(1, Math.cos(t * Math.PI * 2) || 0.1);
        pen.fillStyle = '#744330';
        pen.fillRect(-2.5, -1, 5, 2);
        pen.fillStyle = '#e8a450';
        pen.fillRect(-2, -1, 4, 1);
        pen.restore();
      });
    } else if (job === 'cook' && cue === 'catch') effects.chips(hero.x + side * 18, hero.y - 13, '#f3cd4c', 3);
    else if (cue === 'glow') effects.ring(hero.x, hero.y - 32, 18, '#a8e2c0', 0.9);
  }

  private lightning(x: number, y: number): void {
    const bends = [0, 1, 2, 3, 4].map((i) => [x + (i === 4 ? 0 : (Math.random() - 0.5) * 16), (y * i) / 4] as const);
    this.effects.add(0.2, (pen, t) => {
      pen.strokeStyle = t < 0.5 ? '#fffdf0' : '#fdf2a6';
      pen.lineWidth = 2;
      pen.beginPath();
      for (const [px, py] of bends) pen.lineTo(snap(px), snap(py));
      pen.stroke();
      pen.lineWidth = 1;
    });
  }

  private perform(id: AbilityId): void {
    const { hero, foe, effects, atlas } = this;
    this.landing = 0;
    if (!foe) return;
    const [x0, y0, x1, y1] = [hero.x, hero.y - 12, foe.x, foe.y - this.height(foe) / 2];
    if (id === 'bomb') {
      effects.add(THROWN, (pen, t) =>
        atlas.draw(pen, 'bomb', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 26 + 8, { turn: t * 6 }),
      );
      effects.after(THROWN, () => {
        effects.add(0.16, (pen, t) => {
          pen.fillStyle = t < 0.5 ? '#fffdf0' : '#f3cd4c';
          pen.beginPath();
          pen.arc(snap(x1), snap(y1), 11 + t * 7, 0, Math.PI * 2);
          pen.fill();
        });
        effects.after(0.1, () => effects.puff(x1, y1 + 8));
        effects.ring(x1, y1, 30, '#e8a450', 0.35);
        this.shake = 0.2;
      });
    } else if (id === 'bow')
      for (let i = 0; i < 3; i++)
        effects.after(i * 0.07, () =>
          effects.add(0.18, (pen, t) => {
            pen.strokeStyle = '#f4e8c8';
            pen.beginPath();
            const at = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + (i - 1) * 3];
            pen.moveTo(...at(Math.max(0, t - 0.3)));
            pen.lineTo(...at(t));
            pen.stroke();
          }),
        );
    else if (id === 'grapnel')
      effects.add(0.35, (pen, t) => {
        const u = t < 0.5 ? t * 2 : 2 - t * 2;
        pen.strokeStyle = '#dcc79c';
        pen.beginPath();
        pen.moveTo(x0, y0);
        pen.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u);
        pen.stroke();
        atlas.draw(pen, 'grapnel', x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 8);
      });
    else if (id === 'handbell') for (let i = 0; i < 3; i++) effects.after(i * 0.16, () => effects.ring(x0, y0, 90, '#f3cd4c', 0.7));
    else if (id === 'lamp') effects.ring(x1, y1, 18, '#e8a450', 0.4);
    else {
      const { weapon } = this.game.state.gear;
      const tall = this.height(foe);
      this.landing = this.arts.perform(id, (weapon?.kind ?? 'sword') as Arm, {
        target: () => [foe.x, foe.y - tall / 2],
        ground: foe.y,
        size: tall > 40 ? 1.6 : tall > 20 ? 1.25 : 1,
        weapon: weapon ? itemSprite(weapon) : null,
        shake: (much) => {
          if (!this.calm) this.shake = Math.max(this.shake, much);
        },
        lightning: (x, y) => this.lightning(x, y),
      });
    }
  }

  private height(c: Creature): number {
    const { foe } = this.game.state.act;
    return c !== this.foe ? 18 : foe?.boss ? 46 : foe?.elite ? 30 : 18;
  }

  // ---- Coming and going

  private enter(name: string): void {
    this.name = name;
    this.room = ROOMS[name] as Room;
    this.effects.clear();
    this.atlas.adapt(this.atlas.size, shadeOf(this.room.look));
    this.staged = null;
    this.light.enter(this.room, FINE * this.atlas.size);
    this.enlarged = null;
    this.wild.enter(this.room);
    this.air.enter(this.room.look);
    this.growths = [
      ...this.room.tufts.map(([x, y]) => ({ kind: 'tuft' as const, x, y, away: 0 })),
      ...this.room.pots.map(([x, y]) => ({ kind: 'pot' as const, x, y, away: 0 })),
    ];
    this.herd = [];
    this.met = -1;
    this.chestOpen = 0;
    this.strokes = 0;
    const { task } = this.game.state;
    if (task.kind === 'field' && name.startsWith('field'))
      this.herd = this.room.monsters.map((home) => new Creature((FIELDS[task.field] as Field).monster.id, home));
    this.hero.place(...this.room.hero);
    Object.assign(this.petAt, { x: this.hero.x - 12, y: this.hero.y + 2 });
  }

  update(dt: number): void {
    const { game, hero } = this;
    const { state } = game;
    this.time += dt;
    const name = this.showing === 'village' ? 'village' : roomFor(state.task, state.act.step);
    if (name !== this.wanted) {
      this.wanted = name;
      this.opening = false;
      const first = this.name === '';
      if (first) this.iris = 1;
      void roomPicture(name).then((picture) => {
        const swap = (): void => {
          if (this.wanted !== name) return;
          this.picture = picture;
          this.enter(name);
          this.opening = true;
        };
        // The circle has to be shut before the scenery changes.
        if (this.iris >= 1) swap();
        else this.effects.after(0.24, swap);
      });
    }
    this.iris = Math.max(0, Math.min(1, this.iris + (this.opening ? -dt / 0.34 : dt / 0.2)));

    this.effects.update(dt);
    this.air.update(dt);
    this.light.update(dt);
    this.wild.update(dt);
    this.stage.update(dt);
    this.petBump.update(dt);
    this.hold = Math.max(0, this.hold - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.settle = Math.max(0, this.settle - dt);
    this.chestOpen = Math.max(0, this.chestOpen - dt);
    if (state.wisp.left > 0) this.wispAt.x = this.wispAt.from > 0 ? (16 - state.wisp.left) * 17 - 10 : 250 - (16 - state.wisp.left) * 17;
    if (this.name === 'village') {
      this.village.update(dt, state);
      this.wild.smoke = this.village.smoke(this.room, state);
    }
    if (this.hens.length) {
      for (const h of this.hens) {
        h.x += 95 * dt;
        h.t += dt;
      }
      this.hens = this.hens.filter((h) => h.x < ROOM_W + 12);
    }
    if (this.name !== name || name === 'village') return;

    for (const g of this.growths) g.away = Math.max(0, g.away - dt);
    const slow = this.hold > 0 ? dt * 0.06 : dt;
    for (const c of this.herd) {
      if (c.away > 0) {
        c.away -= dt;
        if (c.away <= 0) {
          c.arrive();
          this.effects.puff(c.x, c.y);
        }
      }
      const { act } = state;
      const mine = c === this.foe && !c.doomed;
      const fight = mine && act.phase === 'fight' ? act.foe : null;
      if (fight) {
        // Whoever comes back to a fight that is under way finds it awake.
        this.unaware = c.roused || fight.calm ? 0 : this.unaware + slow;
        if (this.unaware > 0.8) c.roused = true;
        // Thrown back when the game says so.
        if (fight.reach > this.reach + 0.2) c.shove(hero.x);
        this.reach = fight.reach;
      }
      c.update(slow, {
        hero: [hero.x, hero.y],
        others: this.herd,
        fight: fight && c.roused ? { foe: fight, contact: this.armsLength(fight) } : null,
        wanted: mine && (act.phase === 'walk' || fight !== null),
      });
    }
    if (hero.pose <= 0) this.lead(dt);
    hero.update(slow);
    this.follow(dt);
  }

  /** Decides where the hero ought to be, and walks them there in the time the game allows. */
  private lead(dt: number): void {
    const { hero, room, game } = this;
    const { act, task } = game.state;
    let goal: readonly [number, number] = [hero.x, hero.y];
    let face: Way = hero.way;
    if (task.kind === 'field' || task.kind === 'dungeon') {
      const boss = this.name.startsWith('lair');
      const chest = act.phase === 'open' || (task.kind === 'dungeon' && act.phase === 'walk' && act.step === 4);
      if (chest) {
        goal = [CHEST_SPOT[0], CHEST_SPOT[1] + 18];
        face = 'up';
      } else {
        // Counted from the walk that leads up to a foe, also when the game is already a step ahead.
        const turn = act.phase === 'fight' ? act.met - 1 : act.met;
        if (this.met !== turn) {
          this.met = turn;
          this.chooseTarget(boss);
        }
        if (task.kind === 'dungeon' && !this.arrived && (boss || (act.phase === 'fight' && act.foe))) this.appear(task.region, boss);
        const at = boss
          ? BOSS_SPOT
          : task.kind === 'dungeon'
            ? (room.monsters[this.spot] as [number, number])
            : ([this.foe?.x ?? 120, this.foe?.y ?? 100] as const);
        const fighting = act.phase === 'fight';
        if (isMage(game.state)) this.post ??= this.standoff(at, boss);
        else if (!fighting) {
          const arm = this.armsLength(boss ? { ...NOBODY, boss } : null);
          let side = boss || hero.x < at[0] ? -1 : 1;
          // Not in the river, if there is another side to stand on.
          if (!this.dry(at[0] + side * arm, at[1]) && this.dry(at[0] - side * arm, at[1])) side = -side;
          goal = [at[0] + side * arm, at[1] + (boss ? 2 : 0.5)];
        } else this.post ??= [hero.x, hero.y];
        if (this.post) goal = this.post;
        face = at[0] < hero.x ? 'left' : 'right';
      }
    } else {
      const kind = task.kind === 'forge' ? 'smith' : JOB_SPOT[task.job];
      const benches = room.work[kind] ?? [];
      const bench = benches[this.bench % Math.max(1, benches.length)];
      if (bench) {
        goal = [bench[0], bench[1]];
        face = bench[2];
      }
    }
    if (act.phase === 'down' || this.settle > 0) goal = [hero.x, hero.y];
    const [dx, dy] = [goal[0] - hero.x, goal[1] - hero.y];
    const far = Math.hypot(dx, dy);
    hero.moving = far > 1.5;
    if (hero.moving) {
      const pace = act.phase === 'walk' ? Math.max(40, far / Math.max(0.08, act.left)) : 130;
      const go = Math.min(1, (pace * dt) / far);
      hero.x += dx * go;
      hero.y += dy * go;
      hero.walk(dx * go, dy * go, dt);
      hero.way = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    } else {
      hero.way = face;
      if (act.phase === 'work') this.toil(dt);
    }
  }

  /**
   * Somewhere to cast from: a good way off, on dry and open ground, away from
   * everybody else, and rather near to where the hero is already.
   */
  private standoff([ax, ay]: readonly [number, number], boss: boolean): readonly [number, number] {
    const { hero, room, stage } = this;
    const wanted = boss ? 88 : 76;
    let best: readonly [number, number] = [ax < ROOM_W / 2 ? ax + wanted : ax - wanted, ay];
    let least = 1e9;
    const weigh = (x: number, y: number): void => {
      const [dx, dy] = [Math.abs(x - ax), Math.abs(y - ay)];
      if (dx < 34 || dx > 150 || dy > 60 || !this.dry(x, y)) return;
      const crowd = boss ? 0 : room.monsters.reduce((sum, [mx, my]) => sum + Math.max(0, 34 - Math.hypot(mx - x, (my - y) * 1.4)), 0);
      const hidden = stage.inFront([[x - 9, x + 9, y - 24, y]]).length * 70;
      // Staying where one is, is worth something too: nobody likes a wizard who runs about.
      const cost =
        Math.abs(dx - wanted) * (dx < 52 ? 1.6 : 0.6) +
        dy * 0.8 +
        Math.hypot(hero.x - x, hero.y - y) * 0.55 +
        crowd * 2 +
        hidden +
        (groundAt(room, x, y - 20) === 'w' ? 40 : 0);
      if (cost < least) [best, least] = [[x, y], cost];
    };
    weigh(hero.x, hero.y);
    for (let x = 20; x <= ROOM_W - 20; x += 8) for (let y = 36; y <= ROOM_H - 14; y += 8) weigh(x, y);
    return best;
  }

  /** Somebody to fight next: one who is there to be seen, and if nobody is, the one who is back first. */
  private chooseTarget(boss: boolean): void {
    this.arrived = false;
    this.post = null;
    this.reach = 9;
    if (this.herd.length > 1) {
      const { hero } = this;
      const cost = (c: Creature): number =>
        c.there ? Math.hypot(c.x - hero.x, c.y - hero.y) + Math.random() * 50 : 1e6 + (c.doomed && c.away <= 0 ? 1e6 : c.away);
      this.target = this.herd.reduce((best, c, i) => (cost(c) < cost(this.herd[best] as Creature) ? i : best), 0);
      const c = this.foe as Creature;
      c.roused = false;
      if (!c.there) {
        c.arrive();
        this.effects.puff(c.x, c.y);
      }
    } else if (!boss) this.spot = (this.spot + 1 + Math.floor(Math.random() * (this.room.monsters.length - 1))) % this.room.monsters.length;
  }

  /** In a dungeon nobody waits in plain sight, except the guardian. */
  private appear(region: number, boss: boolean): void {
    const at = boss ? BOSS_SPOT : (this.room.monsters[this.spot] as [number, number]);
    const foe = this.game.state.act.foe;
    const id = boss ? (REGIONS[region] as Region).dungeon.boss.id : (FIELDS[foe?.field ?? 0] as Field).monster.id;
    const guest = new Creature(id, at);
    if (!boss) guest.arrive();
    this.herd = [guest];
    this.target = 0;
    this.arrived = true;
    if (!boss) this.effects.puff(at[0], at[1]);
  }

  /** Moves on to the next tree, rock or bed now and then. */
  private toil(dt: number): void {
    const stay = STAY[this.jobNow];
    this.strokes += dt;
    if (!stay || this.strokes < stay) return;
    this.strokes = 0;
    this.bench++;
  }

  private follow(dt: number): void {
    const { hero, petAt } = this;
    const [dx, dy] = [hero.x - petAt.x, hero.y + 3 - petAt.y];
    const far = Math.hypot(dx, dy);
    // Hurries when it has fallen behind, and does not stop dead when it arrives.
    const wanted = far > 17 ? Math.min(95, 18 + (far - 17) * 4) : 0;
    petAt.pace += (wanted - petAt.pace) * Math.min(1, dt * 7);
    if (petAt.pace < 1) {
      petAt.hops = 0;
      return;
    }
    const go = Math.min(far, petAt.pace * dt);
    petAt.x += (dx / far) * go;
    petAt.y += (dy / far) * go;
    petAt.hops += dt * (1.8 + petAt.pace / 45);
    if (Math.abs(dx) > 2) petAt.left = dx < 0;
  }

  // ---- Drawing

  draw(): void {
    const { pen, picture, room, game, light, wild } = this;
    if (!picture) {
      pen.fillStyle = '#15121f';
      pen.fillRect(0, 0, ROOM_W, ROOM_H);
      return;
    }
    const back = this.backdrop(picture);
    if (this.staged !== back) {
      this.staged = back;
      this.stage.enter(room, back, this.atlas);
    }
    const village = this.name === 'village';
    pen.save();
    if (this.shake > 0 && !this.calm) {
      const much = (this.shake / 0.35) ** 2 * 2.6;
      pen.translate(snap(Math.sin(this.time * 61) * much), snap(Math.cos(this.time * 47) * much * 0.7));
    }
    pen.drawImage(back, 0, 0, ROOM_W, ROOM_H);
    this.twinkle();
    wild.water(pen);
    // First all shadows, on the ground; then everybody, from back to front.
    if (village) this.village.ground(pen, room, game.state, lieOf(room.look));
    else this.shadows();
    const things = village ? this.village.drawables(pen, room, game.state) : this.cast();
    for (const t of this.stage.inFront(village ? this.village.spaces() : this.spaces())) things.push({ y: t.y, draw: () => t.draw(pen) });
    things.sort((a, b) => a.y - b.y);
    for (const thing of things) thing.draw();
    for (const h of this.hens)
      this.atlas.draw(pen, 'hen', h.x, h.y - Math.abs(Math.sin(h.t * 9)) * 4, { flip: true, turn: Math.sin(h.t * 9) * 0.12 });
    this.air.draw(pen);
    wild.air(pen);
    light.over(pen);
    this.effects.draw(pen);
    if (game.state.wisp.left > 0) {
      const y = this.wispAt.y + Math.sin(this.time * 1.6) * 12;
      this.atlas.draw(pen, 'wisp', this.wispAt.x, y + 9, { frame: Math.floor(this.time * 7) % 2, flip: this.wispAt.from < 0, plain: true });
    }
    pen.restore();
    if (this.iris > 0) {
      const { x, y } = village ? { x: 120, y: 90 } : this.hero;
      pen.fillStyle = '#15121f';
      pen.beginPath();
      pen.rect(0, 0, ROOM_W, ROOM_H);
      pen.arc(x, y - 10, Math.max(0, (1 - easeInOut(this.iris)) * 250), 0, Math.PI * 2, true);
      pen.fill();
    }
  }

  private twinkle(): void {
    const { pen, room } = this;
    pen.fillStyle = '#fffdf0';
    room.glints.forEach(([x, y], i) => {
      const t = (this.time * 0.35 + i * 0.37) % 3;
      if (t < 0.12) pen.fillRect(x, y, 3, 0.5);
      else if (t < 0.22) pen.fillRect(x + 0.5, y, 2, 0.5);
      else if (t < 0.3) pen.fillRect(x + 1, y, 1, 0.5);
    });
  }

  private live(c: Creature): Foe | null {
    const { act } = this.game.state;
    return c === this.foe && act.phase === 'fight' && c.there ? act.foe : null;
  }

  /** Everybody who might be standing behind something. */
  private spaces(): Space[] {
    const { hero, petAt } = this;
    const out: Space[] = [[hero.x - 11, hero.x + 11, hero.y - 26, hero.y]];
    if (this.game.state.pet) out.push([petAt.x - 7, petAt.x + 7, petAt.y - 14, petAt.y]);
    for (const c of this.herd) if (c.visible) out.push([c.x - 12, c.x + 12, c.y - this.height(c), c.y]);
    return out;
  }

  private shadows(): void {
    const { pen, atlas, room, hero, petAt, game } = this;
    const lie = lieOf(room.look);
    for (const c of this.herd) if (c.visible) c.cast(pen, atlas, lie, this.live(c));
    if (game.state.pet) atlas.cast(pen, sprite(game.state.pet), petAt.x, petAt.y, lie, { alpha: 0.32, flip: petAt.left });
    for (const g of this.growths) if (g.away <= 0) atlas.cast(pen, this.growth(g), g.x, g.y, lie, { alpha: 0.26 });
    hero.circle(pen);
    hero.cast(pen, lie);
    // Where feet touch the ground it is darkest.
    pen.fillStyle = 'rgba(20,18,34,.24)';
    pen.beginPath();
    this.contact(hero.x, hero.y, 6);
    for (const c of this.herd) if (c.there) this.contact(c.x, c.y, this.live(c)?.boss ? 24 : c.name.startsWith('elite') ? 12 : 7);
    pen.fill();
  }
  private contact(x: number, y: number, w: number): void {
    this.pen.moveTo(snap(x) + w, snap(y) - 0.5);
    this.pen.ellipse(snap(x), snap(y) - 0.5, w, w * 0.3, 0, 0, Math.PI * 2);
  }
  private growth(g: Growth): SpriteName {
    return g.kind === 'pot' ? 'pot' : sprite(`tuft-${this.room.look}`);
  }
  /** Grass and snow come up around the feet of whoever stands in them. */
  private rooted(x: number, y: number, wide: number): void {
    const foot = `foot-${this.room.look}`;
    if (isSprite(foot) && groundAt(this.room, x, y - 1) === 'g') this.atlas.draw(this.pen, foot, x, y + 1, { wide });
  }
  /** Wind goes over the grass in gusts, from left to right. */
  private wind = (x: number): ((h: number) => number) => {
    const { time } = this;
    const gust = 0.5 + 0.5 * Math.sin(time * 0.45 - x * 0.012);
    const bend = (0.5 + gust * 1.5) * (0.6 + 0.4 * Math.sin(time * 2.4 - x * 0.06));
    return (h) => bend * h * h * 1.6;
  };

  /** Everyone and everything on stage, to be sorted by how near they are. */
  private cast(): Drawable[] {
    const { pen, atlas, room, game, hero, petAt } = this;
    const { state } = game;
    const { act, task } = state;
    const out: Drawable[] = [];
    const windy = WINDY.has(room.look) && !this.calm;
    for (const g of this.growths)
      if (g.away <= 0)
        out.push({
          y: g.y,
          draw: () => atlas.draw(pen, this.growth(g), g.x, g.y, windy && g.kind === 'tuft' ? { sway: this.wind(g.x) } : {}),
        });

    const spot = this.spotHere();
    if (spot) out.push({ y: spot.at[1], draw: () => atlas.draw(pen, sprite(`secret-${spot.spot.tool}`), spot.at[0], spot.at[1]) });
    if (this.name === 'farm') this.beds(out);
    if (this.name === 'workshop') this.benches(out);
    if (task.kind === 'dungeon' && this.name.startsWith('hall') && (act.step === 4 || this.chestOpen > 0)) {
      // Hops when the lid flies up.
      const jump = this.chestOpen > 1.3 ? Math.sin(((1.6 - this.chestOpen) / 0.3) * Math.PI) : 0;
      out.push({
        y: CHEST_SPOT[1],
        draw: () =>
          atlas.draw(pen, 'chest', CHEST_SPOT[0], CHEST_SPOT[1] - jump * 3, {
            frame: this.chestOpen > 0 ? 1 : 0,
            tall: 1 + jump * 0.12,
            wide: 1 - jump * 0.08,
          }),
      });
    }

    for (const c of this.herd) {
      if (!c.visible) continue;
      const live = this.live(c);
      out.push({
        y: c.y,
        draw: () => {
          const x = c.draw(pen, atlas, live, this.calm);
          if (c.there) this.rooted(c.x, c.y, c.name.startsWith('elite') ? 1.5 : 1);
          if (!live) return;
          if (live.burn > 0) this.flames(x, c.y);
          if (live.stun > 0)
            for (let n = 0; n < 3; n++) {
              const a = this.time * 4 + n * 2.1;
              const up = live.boss ? 56 : live.elite ? 34 : 22;
              atlas.draw(pen, 'spark', x + Math.cos(a) * 11, c.y - up + Math.sin(a) * 3 + 4, {
                alpha: 0.65 + Math.sin(a) * 0.35,
                plain: true,
                wide: 0.7,
                tall: 0.7,
              });
            }
          if (!live.boss && !live.elite) this.bar(c.x, c.y + 3, live.hp / live.max);
        },
      });
    }

    if (state.pet) {
      const pet = sprite(state.pet);
      const p = petAt.hops % 1;
      const up = petAt.hops ? Math.sin(p * Math.PI) : 0;
      const tall = petAt.hops ? 0.93 + up * 0.13 : 1 + Math.sin(this.time * 2.6) * 0.022 + this.petBump.x * 0.1;
      out.push({
        y: petAt.y,
        draw: () =>
          atlas.draw(pen, pet, petAt.x, petAt.y - up * 4, {
            tall,
            wide: 2 - tall,
            flip: petAt.left !== (pet === 'pet-kettle' || pet === 'pet-lantern'),
          }),
      });
    }
    out.push({
      y: hero.y + 0.5,
      draw: () => {
        hero.draw(pen);
        if (act.phase !== 'down') this.rooted(hero.x, hero.y, 1);
      },
    });
    return out;
  }

  /** Fire licking up from the ground: the hearth without its bowl. */
  private flames(x: number, y: number): void {
    const { pen, atlas, time } = this;
    pen.save();
    pen.beginPath();
    pen.rect(x - 14, y - 30, 28, 31);
    pen.clip();
    for (const [dx, late] of [
      [-5, 0],
      [5, 1.7],
      [0, 3.1],
    ] as const)
      atlas.draw(pen, 'hearth', x + dx, y + 6, {
        alpha: 0.8,
        wide: 0.55,
        tall: 0.85 + Math.sin(time * 13 + late) * 0.13,
        plain: true,
        sway: (h) => Math.sin(time * 9 + late - h * 4) * 1.8 * h,
      });
    pen.restore();
  }

  /** Where things are made. Whoever works there reaches over them, so they stand a little nearer. */
  private benches(out: Drawable[]): void {
    const { pen, atlas, room, hero } = this;
    const job = this.jobNow;
    const [anvil] = room.work.smith ?? [];
    if (anvil) {
      const [x, y] = [anvil[0] + 19, anvil[1] + 2];
      out.push({
        // The hammer comes down on top of it, whoever stands nearer.
        y: anvil[1] - 1,
        draw: () => {
          atlas.cast(pen, 'anvil', x, y, lieOf(room.look), { alpha: 0.3 });
          atlas.draw(pen, 'anvil', x, y);
          if (!hero.working || (job !== 'smelt' && job !== 'forge')) return;
          // The iron on it, still too hot to touch.
          const heat = 0.75 + Math.sin(this.time * 5) * 0.25;
          pen.fillStyle = '#e59a42';
          pen.fillRect(snap(x - 5), y - 16, 9, 1.5);
          pen.fillStyle = `rgba(253,242,166,${heat})`;
          pen.fillRect(snap(x - 4), y - 16, 6, 0.5);
        },
      });
    }
    for (const [kind, name] of [
      ['cook', 'hearth'],
      ['brew', 'cauldron'],
    ] as const)
      for (const [bx, by, way] of room.work[kind] ?? []) {
        const x = bx + (way === 'left' ? -18 : 15);
        const busy = hero.working && job === kind;
        out.push({
          y: by - 0.5,
          draw: () => {
            atlas.cast(pen, name, x, by, lieOf(room.look), { alpha: 0.3 });
            if (kind === 'cook') {
              const flame = Math.sin(this.time * 9) * 0.04 + Math.sin(this.time * 23) * 0.02;
              atlas.draw(pen, name, x, by, {
                plain: true,
                tall: (busy ? 1.04 : 0.94) + flame,
                sway: (h) => Math.sin(this.time * 8 - h * 4) * 1.4 * Math.max(0, h - 0.3),
              });
            } else atlas.draw(pen, name, x, by, {});
          },
        });
        // The ladle goes in at the top: from the rim down the pot is in front of it.
        if (busy && kind === 'brew')
          out.push({
            y: hero.y + 0.6,
            draw: () => {
              pen.save();
              pen.beginPath();
              pen.rect(x - 14, by - 15, 28, 18);
              pen.clip();
              atlas.draw(pen, name, x, by);
              pen.restore();
            },
          });
        if (busy && Math.random() < 0.12) this.wild.puff(x + (Math.random() - 0.5) * 8, by - 18, 2, 2 + Math.random() * 3, 1.3);
      }
  }

  private bar(x: number, y: number, share: number): void {
    const { pen } = this;
    const [left, top, full] = [snap(x) - 11, snap(y), 20 * Math.max(0, share)];
    pen.fillStyle = '#1c1726';
    pen.fillRect(left + 0.5, top, 21, 4);
    pen.fillRect(left, top + 0.5, 22, 3);
    pen.fillStyle = '#5a1a30';
    pen.fillRect(left + 1, top + 1, 20, 2);
    pen.fillStyle = '#c8433f';
    pen.fillRect(left + 1, top + 1, Math.ceil(full * 2) / 2, 2);
    pen.fillStyle = '#f08a6c';
    pen.fillRect(left + 1, top + 1, Math.ceil(full * 2) / 2, 0.5);
  }

  /** The field behind the houses, as far as it has been dug. */
  private beds(out: Drawable[]): void {
    const { pen, atlas, room, game } = this;
    for (let i = 0; i < game.derived.patches; i++) {
      const [x, y] = room.plots[i] as [number, number];
      const patch = game.state.patches[i];
      out.push({
        y: y - 30,
        draw: () => {
          atlas.draw(pen, 'soil', x, y + 3);
          if (!patch || patch.crop < 0) return;
          const ripe = patch.grown >= 1;
          const name = ripe ? sprite(`crop-${patch.crop + 1}`) : patch.grown > 0.45 ? 'grow-2' : 'grow-1';
          if (patch.giant && ripe) {
            pen.save();
            pen.translate(x, snap(y - Math.abs(Math.sin(this.time * 2)) * 2));
            pen.scale(2, 2);
            atlas.draw(pen, name, 0, 0);
            pen.restore();
            return;
          }
          for (let n = 0; n < 3; n++) {
            const hop = ripe ? Math.max(0, Math.sin(this.time * 3 + n + i)) * 2 : 0;
            atlas.draw(pen, name, x + (n - 1) * 10, y - 1 + (n % 2) * 2 - hop);
          }
        },
      });
    }
  }

  /** The secret of this place, while it still is one. */
  private spotHere(): { spot: Spot; at: [number, number] } | null {
    const spot = spotIn(this.name);
    const at = this.room.secrets[0];
    return spot && at && !this.game.state.spots.includes(spot.room) ? { spot, at } : null;
  }

  // ---- Pointing at things

  /** What lies under a point of the picture, and what happens when it is clicked. */
  private under(x: number, y: number): (() => void) | null {
    const { game, room } = this;
    const { state } = game;
    const near = (px: number, py: number, r: number): boolean => Math.hypot(px - x, py - y) < r;
    if (state.wisp.left > 0 && near(this.wispAt.x, this.wispAt.y, 18)) return () => catchWisp(game);
    if (this.name === 'village') return this.underVillage(x, y, near);
    const { task } = state;
    const spot = this.spotHere();
    if (spot && near(spot.at[0], spot.at[1] - 9, 13)) return () => this.probe(spot.spot, spot.at);
    if (this.name === 'farm') {
      const bed = room.plots.findIndex(([px, py]) => Math.abs(px - x) < 18 && Math.abs(py - 6 - y) < 13);
      if (bed >= 0 && (state.patches[bed]?.grown ?? 0) >= 1 && bed < game.derived.patches) return () => this.pick(bed);
    }
    const growth = this.growths.find((g) => g.away <= 0 && near(g.x, g.y - 5, 10));
    if (growth)
      return () => {
        growth.away = 35 + Math.random() * 40;
        if (this.growths.filter((g) => g.kind === 'tuft').length > 1 && this.growths.every((g) => g.away > 0)) gesture(game, 'lawn');
        const gold = cut(game);
        this.effects.chips(growth.x, growth.y - 4, growth.kind === 'pot' ? '#c0703a' : (BLADES[room.look] ?? '#7fb850'), 8);
        this.effects.pop(gold ? 'pip' : 'skill-vigor', growth.x, growth.y - 4);
      };
    const { foe } = this;
    if (
      state.act.phase === 'fight' &&
      foe &&
      near(foe.x, foe.y - this.height(foe) / 2, state.act.foe?.boss ? 36 : state.act.foe?.elite ? 26 : 19)
    )
      return () => this.stab();
    if (state.pet && near(this.petAt.x, this.petAt.y - 6, 9))
      return () => {
        this.petBump.push(9);
        this.effects.pop('skill-vigor', this.petAt.x, this.petAt.y - 10);
        gesture(game, 'pet');
      };
    // The right place looks no different from any other. That is what maps are for.
    if (state.map && task.kind === 'field' && this.name.startsWith('field'))
      return () => {
        for (let i = 0; i < 2; i++) this.effects.chips(x, y, '#7a4f37', 6);
        if (!dig(game, task.field, x, y)) return;
        for (let i = 0; i < 6; i++) this.effects.puff(x + (Math.random() - 0.5) * 24, y - Math.random() * 10);
        this.effects.ring(x, y, 40, '#f3cd4c', 0.9);
      };
    return null;
  }

  private pick(bed: number): void {
    const [x, y] = this.room.plots[bed] as [number, number];
    const crop = this.game.state.patches[bed]?.crop ?? 0;
    if (!harvest(this.game, bed, true)) return;
    for (let i = 0; i < 3; i++) this.effects.after(i * 0.07, () => this.effects.pop(sprite(`crop-${crop + 1}`), x + (i - 1) * 10, y - 6));
    this.effects.chips(x, y - 4, '#7fb850', 8);
  }

  /** People, hens and water: the village has its own small life. */
  private underVillage(x: number, y: number, near: (px: number, py: number, r: number) => boolean): (() => void) | null {
    const { game, room, effects } = this;
    const { buildings } = game.state;
    const say = (what: Gesture, text: string): void => {
      this.say(text);
      gesture(game, what);
    };
    // The hen comes first, or somebody chatting in front of her would shield her for ever.
    if (buildings.henhouse && near(HEN[0], HEN[1], 8))
      return () => {
        effects.pop('puff', HEN[0], HEN[1]);
        const before = game.state.deeds.length;
        say('hen', '“Bok.”');
        if (game.state.deeds.length > before) this.revenge();
      };
    if (this.village.meet(x, y, false))
      return () => {
        this.village.meet(x, y, true);
        say('rumour', RUMOURS[this.rumour++ % RUMOURS.length] as string);
      };
    const at = BUILDINGS.findIndex((b, i) => {
      const [px, py] = room.plots[i] as [number, number];
      return buildings[b.id] && Math.abs(px - x) < 18 && y < py && y > py - 34;
    });
    if (at >= 0) return () => this.visit((BUILDINGS[at] as Building).id);
    if (y > SHORE && Math.abs(x - 120) > 9)
      return () => {
        effects.ring(x, y, 12, '#b3e5f0', 0.7);
        effects.pop('pip', x, y - 6);
        gesture(game, 'coin');
      };
    return null;
  }

  /** Hens. Far too many hens. */
  private revenge(): void {
    this.say('They have been counting.');
    for (let i = 0; i < 26; i++) this.hens.push({ x: -10 - Math.random() * 160, y: 30 + Math.random() * 120, t: Math.random() * 6 });
  }

  /** However fast someone clicks, an arm is only so quick. */
  private stab(): void {
    if (this.time - this.stabbed < 0.12) return;
    this.stabbed = this.time;
    jab(this.game);
  }

  private probe(spot: Spot, [x, y]: [number, number]): void {
    if (!this.game.state.treasures.includes(spot.tool)) return this.say(spot.text);
    const { hero, effects } = this;
    effects.add(0.3, (pen, t) =>
      this.atlas.draw(pen, abilitySprite(spot.tool), hero.x + (x - hero.x) * t, hero.y - 8 + (y - hero.y) * t - Math.sin(t * Math.PI) * 24),
    );
    effects.after(0.3, () => {
      for (let i = 0; i < 5; i++) effects.puff(x + (Math.random() - 0.5) * 18, y - Math.random() * 14);
      this.shake = 0.25;
      openSpot(this.game, spot.room);
    });
  }

  /** For tests: whether the one being fought can be seen, how far off it is, where, and whether it knows. */
  duel(): { seen: boolean; far: number; at: number; roused: boolean } | null {
    const { foe, hero } = this;
    if (this.game.state.act.phase !== 'fight' || !this.game.state.act.foe) return null;
    return {
      seen: foe?.visible === true,
      far: foe ? Math.hypot(foe.x - hero.x, foe.y - hero.y) : 1e9,
      at: foe?.x ?? 0,
      roused: foe?.roused === true,
    };
  }

  clickable = (x: number, y: number): boolean => this.under(x, y) !== null;
  click(x: number, y: number): boolean {
    const action = this.under(x, y);
    action?.();
    return action !== null;
  }
}

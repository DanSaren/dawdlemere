import type { AbilityId } from '../game/content/abilities.ts';
import { ABILITIES } from '../game/content/abilities.ts';
import { FIELDS, type Field, REGIONS, type Region } from '../game/content/world.ts';
import type { GameEvent } from '../game/events.ts';
import type { Game } from '../game/game.ts';
import { jab } from '../game/systems/combat.ts';
import { catchWisp, cut, openSecret } from '../game/systems/finds.ts';
import { Ambience } from './ambience.ts';
import type { Atlas, SpriteName } from './atlas.ts';
import { Effects } from './effects.ts';
import { abilitySprite, drawHeld, Figure, heroColours, heroKey, itemSprite, sprite, type Way } from './look.ts';
import { ROOM_H, ROOM_W, ROOMS, type Room, roomFor, roomPicture } from './rooms.ts';
import { type Drawable, VillageView } from './village.ts';

interface Creature {
  x: number;
  y: number;
  name: SpriteName;
  /** Seconds until it is back; 0 while it is there. */
  away: number;
  flash: number;
  lunge: number;
  beat: number;
  home: readonly [number, number];
}
interface Growth {
  readonly kind: 'tuft' | 'pot';
  readonly x: number;
  readonly y: number;
  away: number;
}

const TOOLS: Partial<Record<string, SpriteName>> = { wood: 'skill-wood', mine: 'skill-mine', smelt: 'hammer-2', forge: 'hammer-2' };
const JOB_SPOT = { wood: 'wood', mine: 'mine', fish: 'fish', smelt: 'smith', cook: 'cook' } as const;
const CHIPS: Partial<Record<string, string>> = { wood: '#d6b07a', mine: '#dfe4e2', smelt: '#f3cd4c', forge: '#f3cd4c' };
const BLADES: Partial<Record<string, string>> = { forest: '#9ba850', hills: '#e8a450', marsh: '#5ab8a0', snow: '#cdeaf0' };
const BOSS_SPOT = [126, 92] as const;
const CHEST_SPOT = [120, 86] as const;
const THROWN = 0.28;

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

  private readonly pen: CanvasRenderingContext2D;
  private readonly atlas: Atlas;
  private readonly game: Game;
  private readonly effects: Effects;
  private readonly air = new Ambience();
  private readonly village: VillageView;
  private readonly figure: Figure;
  private dressed = '';

  private name = '';
  private room: Room = ROOMS.village as Room;
  private picture: HTMLImageElement | null = null;
  private iris = 0;
  private opening = true;
  private wanted = '';

  private time = 0;
  private hero = {
    x: 120,
    y: 100,
    way: 'down' as Way,
    moving: false,
    step: 0,
    swing: 0,
    flash: 0,
    pose: 0,
    held: 'spark' as SpriteName,
    turn: 0,
  };
  private petAt = { x: 110, y: 104, left: false };
  private herd: Creature[] = [];
  private target = 0;
  private growths: Growth[] = [];
  private chestOpen = 0;
  private shake = 0;
  private stabbed = 0;
  private lag = 0;
  private met = -1;
  private spot = 0;
  private arrived = false;
  private bench = 0;
  private strokes = 0;
  private wispAt = { x: 0, y: 0, from: 1 };

  constructor(canvas: HTMLCanvasElement, atlas: Atlas, game: Game) {
    canvas.width = ROOM_W;
    canvas.height = ROOM_H;
    this.pen = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
    this.pen.imageSmoothingEnabled = false;
    this.atlas = atlas;
    this.game = game;
    this.effects = new Effects(atlas);
    this.village = new VillageView(atlas);
    this.figure = new Figure(atlas);
    game.on((e) => game.watched && this.hear(e));
  }

  // ---- What the game reports

  private get foe(): Creature | undefined {
    return this.herd[this.target];
  }

  private hear(e: GameEvent): void {
    const { hero, effects, foe } = this;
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
        hero.swing = 0.24;
        break;
      case 'ability':
        this.perform(e.id);
        break;
      case 'hit': {
        if (!foe) break;
        const { x } = foe;
        effects.after(e.by === 'bomb' || e.by === 'bow' ? THROWN : 0, () => {
          foe.flash = 0.09;
          effects.number(e.amount, x, chest - 14, e.lucky ? 'gold' : e.by === 'click' ? 'green' : 'white');
          if (e.by === 'blow' || e.by === 'click') effects.spark(x + (Math.random() - 0.5) * 10, chest + (Math.random() - 0.5) * 8);
        });
        this.lag = e.by === 'bomb' || e.by === 'bow' ? THROWN : 0;
        break;
      }
      case 'hurt':
        hero.flash = 0.12;
        if (foe) foe.lunge = 0.22;
        if (e.heavy) this.shake = 0.35;
        effects.number(e.amount, hero.x, hero.y - 30, 'red');
        break;
      case 'blocked':
        if (foe) foe.lunge = 0.22;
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
          effects.after(this.lag, () => {
            effects.puff(foe.x, foe.y);
            if (e.boss)
              for (let i = 0; i < 6; i++)
                effects.after(i * 0.12, () => effects.puff(foe.x + (Math.random() - 0.5) * 46, foe.y - Math.random() * 40));
            for (let i = 0; i < (e.boss ? 7 : 2); i++) effects.after(i * 0.06, () => effects.pop('pip', foe.x, foe.y - 6));
            foe.away = e.boss ? 1e9 : 4 + Math.random() * 3;
          });
          this.lag = 0;
        }
        break;
      case 'item':
        if (!e.melted) effects.pop(itemSprite(e.item), (foe ?? hero).x, (foe ?? hero).y - 8);
        break;
      case 'made':
        effects.pop(sprite(e.id), hero.x, hero.y - 16, e.count);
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
      case 'secret':
        if (e.gives === 'bottle') this.lift('bottle');
        break;
    }
  }

  /** Holds something up for everyone to see. */
  private lift(name: SpriteName): void {
    this.hero.held = name;
    this.hero.pose = 1.7;
    this.effects.ring(this.hero.x, this.hero.y - 24, 22, '#fdf2a6', 0.9);
  }

  private perform(id: AbilityId): void {
    const { hero, foe, effects, atlas } = this;
    if (!foe) return;
    const [x0, y0, x1, y1] = [hero.x, hero.y - 12, foe.x, foe.y - this.height(foe) / 2];
    if (id === 'spin') {
      hero.turn = 0.36;
      effects.add(0.36, (pen, t) => {
        pen.strokeStyle = t < 0.5 ? '#fffdf0' : '#cdeaf0';
        pen.lineWidth = 3 * (1 - t) + 1;
        pen.beginPath();
        pen.ellipse(hero.x, hero.y - 8, 23, 15, 0, t * 9, t * 9 + 4 * (1 - t * 0.5));
        pen.stroke();
        pen.lineWidth = 1;
      });
    } else if (id === 'bomb') {
      effects.add(THROWN, (pen, t) =>
        atlas.draw(pen, 'bomb', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 26 + 8, { turn: t * 6 }),
      );
      effects.after(THROWN, () => {
        effects.add(0.16, (pen, t) => {
          pen.fillStyle = t < 0.5 ? '#fffdf0' : '#f3cd4c';
          pen.beginPath();
          pen.arc(Math.round(x1), Math.round(y1), 11 + t * 7, 0, Math.PI * 2);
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
  }

  private height(c: Creature): number {
    return c === this.herd[this.target] && this.game.state.act.foe?.boss ? 46 : 18;
  }

  // ---- Coming and going

  private enter(name: string): void {
    this.name = name;
    this.room = ROOMS[name] as Room;
    this.effects.clear();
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
      this.herd = this.room.monsters.map((home) => this.creature((FIELDS[task.field] as Field).monster.id, home));
    Object.assign(this.hero, { x: this.room.hero[0], y: this.room.hero[1], way: 'down', pose: 0 });
    Object.assign(this.petAt, { x: this.hero.x - 12, y: this.hero.y + 2 });
  }

  private creature(id: string, home: readonly [number, number]): Creature {
    return { x: home[0], y: home[1], home, name: sprite(id), away: 0, flash: 0, lunge: 0, beat: Math.random() * 6 };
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
    hero.swing = Math.max(0, hero.swing - dt);
    hero.flash = Math.max(0, hero.flash - dt);
    hero.turn = Math.max(0, hero.turn - dt);
    hero.pose = Math.max(0, hero.pose - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.chestOpen = Math.max(0, this.chestOpen - dt);
    if (state.wisp.left > 0) this.wispAt.x = this.wispAt.from > 0 ? (16 - state.wisp.left) * 17 - 10 : 250 - (16 - state.wisp.left) * 17;
    if (this.name === 'village') this.village.update(dt, state);
    if (heroKey(state) !== this.dressed) {
      this.dressed = heroKey(state);
      this.figure.dress(...heroColours(state));
    }
    if (this.name !== name || name === 'village') return;

    for (const g of this.growths) g.away = Math.max(0, g.away - dt);
    for (const c of this.herd) {
      c.beat += dt;
      c.flash = Math.max(0, c.flash - dt);
      c.lunge = Math.max(0, c.lunge - dt);
      if (c.away > 0) {
        c.away -= dt;
        if (c.away <= 0) {
          c.away = 0;
          [c.x, c.y] = c.home;
          this.effects.puff(c.x, c.y);
        }
      } else if (c !== this.foe || state.act.phase !== 'fight') {
        // Those left alone potter about their spot.
        c.x += (c.home[0] + Math.sin(c.beat * 0.5) * 8 - c.x) * dt;
        c.y += (c.home[1] + Math.sin(c.beat * 0.37) * 4 - c.y) * dt;
      }
    }
    if (hero.pose <= 0) this.lead(dt);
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
        const side = boss || hero.x < at[0] ? -1 : 1;
        goal = [at[0] + side * (boss ? 48 : 21), at[1] + (boss ? 2 : 1)];
        face = side < 0 ? 'right' : 'left';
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
    if (act.phase === 'down') goal = [hero.x, hero.y];
    const [dx, dy] = [goal[0] - hero.x, goal[1] - hero.y];
    const far = Math.hypot(dx, dy);
    hero.moving = far > 1.5;
    if (hero.moving) {
      const pace = act.phase === 'walk' ? Math.max(40, far / Math.max(0.08, act.left)) : 130;
      const go = Math.min(1, (pace * dt) / far);
      hero.x += dx * go;
      hero.y += dy * go;
      hero.step += dt * Math.min(14, 5 + pace / 14);
      hero.way = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    } else {
      hero.way = face;
      if (act.phase === 'work') this.toil(dt);
    }
  }

  private chooseTarget(boss: boolean): void {
    this.arrived = false;
    if (this.herd.length > 1) {
      const there = this.herd.map((c, i) => ({
        i,
        near: c.away > 0 ? 1e6 + c.away : Math.hypot(c.x - this.hero.x, c.y - this.hero.y) + Math.random() * 60,
      }));
      this.target = there.sort((a, b) => a.near - b.near)[0]?.i ?? 0;
      const c = this.foe as Creature;
      if (c.away > 0) {
        c.away = 0;
        [c.x, c.y] = c.home;
        this.effects.puff(c.x, c.y);
      }
    } else if (!boss) this.spot = (this.spot + 1 + Math.floor(Math.random() * (this.room.monsters.length - 1))) % this.room.monsters.length;
  }

  /** In a dungeon nobody waits in plain sight, except the guardian. */
  private appear(region: number, boss: boolean): void {
    const at = boss ? BOSS_SPOT : (this.room.monsters[this.spot] as [number, number]);
    const foe = this.game.state.act.foe;
    const id = boss ? (REGIONS[region] as Region).dungeon.boss.id : (FIELDS[foe?.field ?? 0] as Field).monster.id;
    this.herd = [this.creature(id, at)];
    this.target = 0;
    this.arrived = true;
    if (!boss) this.effects.puff(at[0], at[1]);
  }

  private toil(dt: number): void {
    const { hero, game } = this;
    const { task } = game.state;
    const job = task.kind === 'forge' ? 'forge' : task.kind === 'job' ? task.job : '';
    const before = Math.floor(this.strokes / 0.8);
    this.strokes += dt;
    if (!TOOLS[job] || Math.floor(this.strokes / 0.8) === before) return;
    hero.swing = 0.24;
    this.effects.after(0.14, () => this.effects.chips(hero.x, hero.y - 20, CHIPS[job] as string));
    if (this.strokes > 24 && job !== 'forge') {
      this.strokes = 0;
      this.bench++;
    }
  }

  private follow(dt: number): void {
    const { hero, petAt } = this;
    const [dx, dy] = [hero.x - petAt.x, hero.y + 3 - petAt.y];
    const far = Math.hypot(dx, dy);
    if (far < 17) return;
    petAt.x += (dx / far) * Math.min(far - 16, 70 * dt);
    petAt.y += (dy / far) * Math.min(far - 16, 70 * dt);
    petAt.left = dx < 0;
  }

  // ---- Drawing

  draw(): void {
    const { pen, picture, room, game } = this;
    if (!picture) {
      pen.fillStyle = '#15121f';
      pen.fillRect(0, 0, ROOM_W, ROOM_H);
      return;
    }
    pen.save();
    if (this.shake > 0 && !this.calm) pen.translate(Math.round(Math.sin(this.time * 70) * 2), Math.round(Math.cos(this.time * 55)));
    pen.drawImage(picture, 0, 0);
    this.twinkle();
    const things = this.name === 'village' ? this.village.drawables(pen, room, game.state) : this.cast();
    things.sort((a, b) => a.y - b.y);
    for (const thing of things) thing.draw();
    this.air.draw(pen);
    this.effects.draw(pen);
    if (game.state.wisp.left > 0) {
      const y = this.wispAt.y + Math.sin(this.time * 1.6) * 12;
      this.atlas.draw(pen, 'wisp', this.wispAt.x, y + 9, { frame: Math.floor(this.time * 7) % 2, flip: this.wispAt.from < 0 });
    }
    pen.restore();
    if (this.iris > 0) {
      const { x, y } = this.name === 'village' ? { x: 120, y: 90 } : this.hero;
      pen.fillStyle = '#15121f';
      pen.beginPath();
      pen.rect(0, 0, ROOM_W, ROOM_H);
      pen.arc(x, y - 10, Math.max(0, (1 - this.iris) * 250), 0, Math.PI * 2, true);
      pen.fill();
    }
  }

  private twinkle(): void {
    const { pen, room } = this;
    pen.fillStyle = '#fffdf0';
    room.glints.forEach(([x, y], i) => {
      const t = (this.time * 0.35 + i * 0.37) % 3;
      if (t < 0.16) pen.fillRect(x, y, 3, 1);
      else if (t < 0.3) pen.fillRect(x + 1, y, 2, 1);
    });
  }

  private shadow(x: number, y: number, w: number): void {
    const { pen } = this;
    pen.fillStyle = 'rgba(28,23,38,.3)';
    pen.beginPath();
    pen.ellipse(Math.round(x), Math.round(y) - 1, w, w * 0.32, 0, 0, Math.PI * 2);
    pen.fill();
  }

  /** Everyone and everything on stage, to be sorted by how near they are. */
  private cast(): Drawable[] {
    const { pen, atlas, room, game, hero, petAt } = this;
    const { state } = game;
    const { act, task } = state;
    const out: Drawable[] = [];
    for (const g of this.growths)
      if (g.away <= 0) out.push({ y: g.y, draw: () => atlas.draw(pen, g.kind === 'pot' ? 'pot' : sprite(`tuft-${room.look}`), g.x, g.y) });

    if (task.kind === 'field') {
      const { secret } = FIELDS[task.field] as Field;
      const at = room.secrets[0];
      if (at && !state.secrets.includes(task.field))
        out.push({ y: at[1], draw: () => atlas.draw(pen, sprite(`secret-${secret.tool}`), at[0], at[1]) });
    }
    if (this.name === 'workshop') {
      const [anvil] = room.work.smith ?? [];
      if (anvil) out.push({ y: anvil[1] - 12, draw: () => atlas.draw(pen, 'anvil', anvil[0], anvil[1] - 12) });
      room.work.cook?.forEach(([x, y, way], i) => {
        out.push({
          y,
          draw: () =>
            atlas.draw(pen, i ? 'cauldron' : 'hearth', x + (way === 'left' ? -18 : 18), y, {
              squash: i ? 1 : 0.96 + Math.sin(this.time * 9) * 0.05,
            }),
        });
      });
    }
    if (task.kind === 'dungeon' && this.name.startsWith('hall') && (act.step === 4 || this.chestOpen > 0))
      out.push({
        y: CHEST_SPOT[1],
        draw: () => atlas.draw(pen, 'chest', CHEST_SPOT[0], CHEST_SPOT[1], { frame: this.chestOpen > 0 ? 1 : 0 }),
      });

    this.herd.forEach((c, i) => {
      if (c.away > 0) return;
      const live = i === this.target && act.phase === 'fight' ? act.foe : null;
      const lunge = Math.sin((c.lunge / 0.22) * Math.PI) * 7;
      const toward = Math.sign(hero.x - c.x) || -1;
      const waiting = live?.windup ? Math.round(Math.sin(this.time * 40)) : 0;
      const asleep = (live?.stun ?? 0) > 0;
      const squash = live?.windup ? 1.06 : asleep ? 0.94 : 1 + Math.sin(c.beat * (live ? 6 : 3)) * 0.035;
      out.push({
        y: c.y,
        draw: () => {
          const x = c.x + lunge * toward + waiting;
          this.shadow(c.x, c.y, live?.boss ? 28 : 9);
          atlas.draw(pen, c.name, x, c.y, {
            squash,
            flip: !live?.boss && toward > 0 !== (c.name === 'thornhog'),
            ...(c.flash > 0 ? { tint: 'white' as const } : {}),
          });
          if (!live) return;
          if (live.burn > 0) atlas.draw(pen, 'hearth', x, c.y + 2, { alpha: 0.75, squash: 0.7 + Math.sin(this.time * 14) * 0.08 });
          if (asleep)
            for (let s = 0; s < 3; s++)
              atlas.draw(
                pen,
                'spark',
                x + Math.cos(this.time * 4 + s * 2.1) * 12,
                c.y - (live.boss ? 56 : 22) + Math.sin(this.time * 4 + s * 2.1) * 3 + 6,
                { alpha: 0.9 },
              );
          if (!live.boss) this.bar(c.x, c.y + 3, live.hp / live.max);
        },
      });
    });

    if (state.pet) {
      const pet = sprite(state.pet);
      const hop = Math.abs(Math.sin(this.time * (hero.moving ? 9 : 2))) * (hero.moving ? 3 : 1);
      out.push({
        y: petAt.y,
        draw: () => {
          this.shadow(petAt.x, petAt.y, 5);
          atlas.draw(pen, pet, petAt.x, petAt.y - hop, { flip: petAt.left !== (pet === 'pet-kettle' || pet === 'pet-lantern') });
        },
      });
    }
    out.push({ y: hero.y + 0.5, draw: () => this.drawHero() });
    return out;
  }

  private bar(x: number, y: number, share: number): void {
    const { pen } = this;
    pen.fillStyle = '#1c1726';
    pen.fillRect(Math.round(x) - 11, Math.round(y), 22, 4);
    pen.fillStyle = '#7a2236';
    pen.fillRect(Math.round(x) - 10, Math.round(y) + 1, 20, 2);
    pen.fillStyle = '#e26850';
    pen.fillRect(Math.round(x) - 10, Math.round(y) + 1, Math.ceil(20 * Math.max(0, share)), 2);
  }

  private drawHero(): void {
    const { pen, atlas, hero, game } = this;
    const { state } = game;
    const { act, task, gear } = state;
    this.shadow(hero.x, hero.y, 7);
    if (act.phase === 'down') {
      this.figure.draw(pen, hero.x, hero.y + 3, 'down', { turn: Math.PI / 2 });
      for (let s = 0; s < 3; s++)
        atlas.draw(pen, 'spark', hero.x + 6 + Math.cos(this.time * 3 + s * 2.1) * 9, hero.y - 14 + Math.sin(this.time * 3 + s * 2.1) * 3);
      return;
    }
    if (hero.pose > 0) {
      this.figure.draw(pen, hero.x, hero.y, 'down');
      atlas.draw(pen, hero.held, hero.x, hero.y - 20 - Math.min(3, (1.7 - hero.pose) * 12));
      return;
    }
    const left = hero.way === 'left';
    const way: Way = hero.turn > 0 ? ((['down', 'left', 'up', 'right'] as const)[Math.floor(hero.turn * 22) % 4] as Way) : hero.way;
    const push = hero.swing > 0 && act.phase === 'fight' ? Math.sin((hero.swing / 0.24) * Math.PI) * 5 * (left ? -1 : 1) : 0;
    const look = { frame: hero.moving ? Math.floor(hero.step) % 4 : 0, ...(hero.flash > 0 ? { tint: 'white' as const } : {}) };
    const [x, y] = [hero.x + push, hero.y];

    // What is in hand: the weapon in a fight, the tool at work.
    const job = task.kind === 'forge' ? 'forge' : task.kind === 'job' ? task.job : '';
    const working = act.phase === 'work' && !hero.moving;
    const held = act.phase === 'fight' && gear.weapon ? itemSprite(gear.weapon) : working ? TOOLS[job] : undefined;
    const swung = hero.swing > 0 ? 1 - hero.swing / 0.24 : -1;
    const angle = swung < 0 ? -0.5 : -1.3 + swung * 2.7;
    const behind = way === 'up';
    const drawHeldNow = (): void => {
      if (held && !hero.moving && hero.turn <= 0) drawHeld(atlas, pen, held, x + (left ? -5 : 5), y - 7, angle, left);
    };
    if (behind) drawHeldNow();
    this.figure.draw(pen, x, y, way, look);
    if (!behind) drawHeldNow();
    if (act.phase === 'fight' && swung >= 0 && swung < 0.75)
      atlas.draw(pen, 'slash', x + (left ? -12 : 12), y + 4, { flip: left, alpha: 1 - swung });
    if (act.shield > 0 && gear.shield) atlas.draw(pen, itemSprite(gear.shield), x + (left ? -7 : 7), y - 1);
    else if (act.shield > 0) atlas.draw(pen, 'skill-guard', x + (left ? -7 : 7), y - 1);
    if (working && job === 'fish') this.drawLine(x, y);
    if (working && job === 'cook') this.steam(x + (left ? -18 : 18), y - 18);
  }

  private drawLine(x: number, y: number): void {
    const { pen, hero } = this;
    const [dx, dy] = hero.way === 'left' ? [-1, 0] : hero.way === 'right' ? [1, 0] : [0, 1];
    const bob = Math.sin(this.time * 2.2) > 0.9 ? 1 : 0;
    const [tipX, tipY] = [x + (dx || 0.6) * 13, y - 18];
    const [endX, endY] = [Math.round(x + (dx || 0.6) * 24), Math.round(y + 4 + dy * 14) + bob];
    pen.strokeStyle = '#7a4f37';
    pen.beginPath();
    pen.moveTo(x + dx * 4, y - 7);
    pen.lineTo(tipX, tipY);
    pen.stroke();
    pen.strokeStyle = 'rgba(255,253,240,.7)';
    pen.beginPath();
    pen.moveTo(tipX, tipY);
    pen.quadraticCurveTo(endX, tipY + 4, endX, endY);
    pen.stroke();
    pen.fillStyle = '#fffdf0';
    pen.fillRect(endX - 1, endY - 1, 3, 2);
    pen.fillStyle = '#b8383c';
    pen.fillRect(endX - 1, endY + 1, 3, 2);
  }

  private steam(x: number, y: number): void {
    const { pen } = this;
    for (let i = 0; i < 3; i++) {
      const t = (this.time * 0.5 + i / 3) % 1;
      pen.globalAlpha = 0.5 * (1 - t);
      pen.fillStyle = '#fffdf0';
      pen.fillRect(Math.round(x + Math.sin(t * 5 + i) * 3), Math.round(y - t * 16), 2, 2);
    }
    pen.globalAlpha = 1;
  }

  // ---- Pointing at things

  /** What lies under a point of the picture, and what happens when it is clicked. */
  private under(x: number, y: number): (() => void) | null {
    const { game, room } = this;
    const { state } = game;
    const near = (px: number, py: number, r: number): boolean => Math.hypot(px - x, py - y) < r;
    if (state.wisp.left > 0 && near(this.wispAt.x, this.wispAt.y, 18)) return () => catchWisp(game);
    if (this.name === 'village') return null;
    const { task } = state;
    const at = room.secrets[0];
    if (task.kind === 'field' && at && !state.secrets.includes(task.field) && near(at[0], at[1] - 9, 13))
      return () => this.probe(task.field, at);
    const growth = this.growths.find((g) => g.away <= 0 && near(g.x, g.y - 5, 10));
    if (growth)
      return () => {
        growth.away = 35 + Math.random() * 40;
        const gold = cut(game);
        this.effects.chips(growth.x, growth.y - 4, growth.kind === 'pot' ? '#c0703a' : (BLADES[room.look] ?? '#7fb850'), 8);
        this.effects.pop(gold ? 'pip' : 'skill-vigor', growth.x, growth.y - 4);
      };
    const { foe } = this;
    if (state.act.phase === 'fight' && foe && near(foe.x, foe.y - this.height(foe) / 2, state.act.foe?.boss ? 36 : 19))
      return () => this.stab();
    if (state.pet && near(this.petAt.x, this.petAt.y - 6, 9)) return () => this.effects.pop('skill-vigor', this.petAt.x, this.petAt.y - 10);
    return null;
  }

  /** However fast someone clicks, an arm is only so quick. */
  private stab(): void {
    if (this.time - this.stabbed < 0.12) return;
    this.stabbed = this.time;
    jab(this.game);
  }

  private probe(field: number, [x, y]: [number, number]): void {
    const { secret } = FIELDS[field] as Field;
    if (!this.game.state.treasures.includes(secret.tool)) return this.say(secret.text);
    const { hero, effects } = this;
    effects.add(0.3, (pen, t) =>
      this.atlas.draw(
        pen,
        abilitySprite(secret.tool),
        hero.x + (x - hero.x) * t,
        hero.y - 8 + (y - hero.y) * t - Math.sin(t * Math.PI) * 24,
      ),
    );
    effects.after(0.3, () => {
      for (let i = 0; i < 5; i++) effects.puff(x + (Math.random() - 0.5) * 18, y - Math.random() * 14);
      this.shake = 0.25;
      openSecret(this.game, field);
    });
  }

  clickable = (x: number, y: number): boolean => this.under(x, y) !== null;
  click(x: number, y: number): boolean {
    const action = this.under(x, y);
    action?.();
    return action !== null;
  }
  readonly toolName = (field: number): string => ABILITIES[(FIELDS[field] as Field).secret.tool].name;
}

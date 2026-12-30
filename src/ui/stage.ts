import { button, el, type Live } from '../core/dom.ts';
import { TREASURE } from '../game/content/abilities.ts';
import { BOSS, REGIONS, TRAITS } from '../game/content/world.ts';
import type { BuffId } from '../game/state.ts';
import { boxOf, FINE } from '../scene/atlas.ts';
import { ROOM_H, ROOM_W } from '../scene/rooms.ts';
import type { Scene } from '../scene/scene.ts';
import type { Ui } from './context.ts';
import { icon } from './icon.ts';
import { tip } from './tooltip.ts';
import { type Banner, field, region, taskWords } from './words.ts';

const BUFFS: Record<BuffId, [string, 'boots-9' | 'house' | 'star' | 'pipe' | 'lantern' | 'meal-5']> = {
  hurry: ['Tailwind: everything goes much faster', 'boots-9'],
  fortune: ['Market day: the village earns threefold', 'house'],
  bounty: ['Clear head: double experience and gold from foes', 'star'],
  reel: ['The Miller’s Reel: work goes a quarter faster', 'pipe'],
  festival: ['Good spirits after the festival: 20% more experience', 'lantern'],
  fed: ['Well fed: 10% more damage', 'meal-5'],
};
const BANNER_TIME = 3200;
const STEPS = [1.5, 1, 0.75, 0.5] as const;

/** The picture and everything written on it. */
export class Stage {
  readonly node: HTMLElement;
  readonly canvas = el('canvas');
  private readonly queue: Banner[] = [];
  private readonly banner = el('div', 'banner');
  private readonly bubble = el('div', 'bubble');
  /** Told by whoever decides what the picture shows. */
  villageShown = (): boolean => false;
  private scene: Scene | null = null;
  private showing = 0;
  private bubbleTimer = 0;

  constructor(ui: Ui, live: Live, toggleMini: () => void, pipe: HTMLElement) {
    const { game } = ui;
    const { state } = game;
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'The place where your hero is');
    this.banner.setAttribute('role', 'status');
    this.banner.hidden = true;
    this.bubble.hidden = true;

    const place = live.text(() => (this.villageShown() ? 'Dawdlemere' : taskWords(state.task).title), 'place');
    const buffs = el('div', 'buffs');
    for (const id of Object.keys(BUFFS) as BuffId[]) {
      const [about, face] = BUFFS[id];
      const chip = el(
        'span',
        'buff',
        icon(face, 1),
        live.text(() =>
          (state.buffs[id] ?? 0) > 99 ? `${Math.ceil((state.buffs[id] ?? 0) / 60)}m` : `${Math.ceil(state.buffs[id] ?? 0)}`,
        ),
      );
      buffs.append(
        live.show(
          tip(chip, () => [about]),
          () => (state.buffs[id] ?? 0) > 0,
        ),
      );
    }
    const mini = tip(button('mini-button', toggleMini, '▣'), () => [ui.settings.mini ? 'Show everything' : 'Only the picture']);
    mini.setAttribute('aria-label', 'Small window');

    const boss = (): boolean => state.act.foe?.boss === true || state.act.foe?.elite === true;
    const named = (): string => {
      const { foe } = state.act;
      return foe?.elite ? field(foe.field).elite.name : state.task.kind === 'dungeon' ? region(state.task.region).dungeon.boss.name : '';
    };
    const cast = live.show(
      el(
        'div',
        'cast',
        live.bar(
          'cast-bar',
          () => 1 - (state.act.foe?.windup ?? 0) / BOSS.windup,
          () => {
            const r = REGIONS[state.task.kind === 'dungeon' ? state.task.region : 0];
            return r ? `${r.dungeon.boss.name} ${r.dungeon.boss.slam}` : '';
          },
        ),
        live.text(() => {
          const r = state.task.kind === 'dungeon' ? region(state.task.region) : null;
          const tool = r?.dungeon.treasure;
          return tool && state.treasures.includes(tool) ? `Now! Shield, or ${TREASURE[tool].name}` : 'Now! Raise your shield';
        }, 'cast-hint'),
      ),
      () => (state.act.foe?.windup ?? 0) > 0,
    );
    const guardian = live.show(
      el(
        'div',
        'guardian',
        live.text(named, 'title'),
        live.text(() => (state.act.foe?.elite ? TRAITS[field(state.act.foe.field).elite.trait] : ''), 'trait'),
        live.bar('guardian-bar', () => (state.act.foe ? state.act.foe.hp / state.act.foe.max : 0)),
      ),
      boss,
    );
    this.node = el(
      'section',
      'stage',
      this.canvas,
      el('div', 'corner', place),
      el('div', 'corner right', buffs, mini),
      guardian,
      cast,
      this.banner,
      this.bubble,
      pipe,
    );
  }

  attach(scene: Scene): void {
    this.scene = scene;
    const at = (e: PointerEvent): [number, number] => {
      const r = this.canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * ROOM_W, ((e.clientY - r.top) / r.height) * ROOM_H];
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0 && scene.click(...at(e))) e.preventDefault();
    });
    this.canvas.addEventListener('pointermove', (e) => this.canvas.classList.toggle('point', scene.clickable(...at(e))));
    scene.say = (text) => this.say(text);
  }

  announce(banner: Banner): void {
    // Only the last few matter after a flood of them.
    if (this.queue.length > 3) this.queue.splice(1, 1);
    this.queue.push(banner);
    if (!this.showing) this.next();
  }

  private next(): void {
    const banner = this.queue.shift();
    if (!banner) {
      this.showing = 0;
      this.banner.hidden = true;
      return;
    }
    this.banner.replaceChildren(
      icon(banner.icon, 4 * 16 > boxOf(banner.icon)[2] * 2 - 1 ? 4 : 2),
      el('div', '', el('b', '', banner.title), el('span', '', banner.text)),
    );
    this.banner.hidden = false;
    this.banner.classList.remove('in');
    void this.banner.offsetWidth;
    this.banner.classList.add('in');
    this.showing = window.setTimeout(() => this.next(), BANNER_TIME);
  }

  say(text: string): void {
    if (!text) return;
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    clearTimeout(this.bubbleTimer);
    this.bubbleTimer = window.setTimeout(() => (this.bubble.hidden = true), 4200);
  }

  /**
   * Enlarges the picture by whole pixels, so that it stays sharp. In between
   * there is one more size, at one and a half, for which the scene keeps
   * pictures of its own.
   */
  fit(width: number, height: number): number {
    const ratio = window.devicePixelRatio || 1;
    const room = Math.min((width * ratio) / (ROOM_W * FINE), (height * ratio) / (ROOM_H * FINE));
    const steps = room >= 2 ? Math.floor(room) : (STEPS.find((s) => s <= room) ?? 0.5);
    this.scene?.resize(steps === 1.5 ? 1.5 : 1);
    this.canvas.style.imageRendering = steps < 1 ? 'auto' : 'pixelated';
    const wide = (steps * ROOM_W * FINE) / ratio;
    this.canvas.style.width = `${wide}px`;
    this.canvas.style.height = `${(steps * ROOM_H * FINE) / ratio}px`;
    this.node.style.width = `${wide}px`;
    return wide;
  }
}

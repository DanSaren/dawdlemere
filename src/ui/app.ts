import { Music } from '../audio/music.ts';
import { Sound } from '../audio/sound.ts';
import { Clock } from '../clock.ts';
import { button, el, Live } from '../core/dom.ts';
import { REGIONS } from '../game/content/world.ts';
import type { Game } from '../game/game.ts';
import { setMiniWindow } from '../platform/native.ts';
import { claimGame, writeSave, writeSpare } from '../platform/save.ts';
import { loadSettings, saveSettings } from '../platform/settings.ts';
import type { Atlas, SpriteName } from '../scene/atlas.ts';
import { ROOMS, roomFor } from '../scene/rooms.ts';
import { Scene } from '../scene/scene.ts';
import type { PanelBuilder, PanelId, Ui } from './context.ts';
import { abilityBar, hud } from './hud.ts';
import { icon } from './icon.ts';
import { Log } from './log.ts';
import { bookPanel } from './panels/book.ts';
import { heroPanel } from './panels/hero.ts';
import { settingsPanel } from './panels/settings.ts';
import { villagePanel } from './panels/village.ts';
import { workPanel } from './panels/work.ts';
import { showRegion, worldPanel } from './panels/world.ts';
import { reportCard } from './report.ts';
import { Stage } from './stage.ts';
import { sweepTooltip, tip } from './tooltip.ts';
import { tell } from './words.ts';

const PANELS: Record<PanelId, { name: string; icon: SpriteName; build: PanelBuilder }> = {
  world: { name: 'World', icon: 'map', build: worldPanel },
  hero: { name: 'Hero', icon: 'satchel', build: heroPanel },
  work: { name: 'Work', icon: 'tools', build: workPanel },
  village: { name: 'Village', icon: 'house', build: villagePanel },
  book: { name: 'Book', icon: 'book', build: bookPanel },
  settings: { name: 'Settings', icon: 'cog', build: settingsPanel },
};
const PANEL_WIDTH = 424;
const BELOW_STAGE = 268;
const NARROW = 820;

/** Puts the game, the picture, the sounds and the page together, and keeps them going. */
export class App {
  private readonly game: Game;
  private readonly settings = loadSettings();
  private readonly sound = new Sound(this.settings);
  private readonly music = new Music(this.sound, this.settings);
  private readonly live = new Live();
  private panelLive = new Live();
  private readonly log = new Log();
  private readonly stage: Stage;
  private readonly scene: Scene;
  private readonly clock: Clock;
  private readonly panel = el('div', 'panel-body');
  private readonly root: HTMLElement;
  private open: PanelId = 'world';
  private stopped = false;
  private drawn = 0;

  constructor(root: HTMLElement, game: Game, atlas: Atlas) {
    this.root = root;
    this.game = game;
    const ui: Ui = {
      game,
      settings: this.settings,
      open: (id) => this.show(id),
      say: (text) => this.stage.say(text),
      click: () => this.sound.click(),
    };
    this.stage = new Stage(ui, this.live, () => this.setMini(!this.settings.mini));
    this.scene = new Scene(this.stage.canvas, atlas, game);
    this.stage.attach(this.scene);
    this.stage.villageShown = () => this.scene.showing === 'village';
    const abilities = abilityBar(ui, this.live);

    const tabs = el('nav', 'tabs');
    for (const [id, p] of Object.entries(PANELS) as [PanelId, (typeof PANELS)[PanelId]][]) {
      const b = tip(
        button(
          '',
          () => {
            this.sound.click();
            this.show(id);
          },
          icon(p.icon),
        ),
        () => [p.name],
      );
      b.setAttribute('aria-label', p.name);
      this.live.toggle(b, 'on', () => this.open === id);
      tabs.append(b);
    }
    const left = el('div', 'left', this.stage.node, el('section', 'hud', ...hud(ui, this.live), abilities.node), this.log.node);
    root.replaceChildren(left, el('aside', 'side', tabs, this.panel));
    root.removeAttribute('aria-busy');

    this.ui = ui;
    this.clock = new Clock(game, (report) => {
      const card = reportCard(report);
      document.body.append(card);
      card.showModal();
    });
    game.on((e) => {
      const { line, banner } = tell(e);
      if (!game.watched) return;
      if (e.type === 'region' && e.region + 1 < REGIONS.length) showRegion(e.region + 1);
      if (line) this.log.add(line, e.type === 'made' ? e.count : 1);
      if (banner) this.stage.announce(banner);
      this.sound.hear(e, document.hasFocus());
    });
    this.listen(abilities.press);
  }

  private readonly ui: Ui;

  start(): void {
    claimGame(() => {
      window.dispatchEvent(new Event('dawdlemere-stop'));
      this.root.replaceChildren(
        el(
          'div',
          'elsewhere',
          el('h1', '', 'Dawdlemere'),
          el('p', '', 'The game goes on in another window.'),
          button('gold', () => location.reload(), 'Play here instead'),
        ),
      );
    });
    this.clock.start();
    this.show('world');
    this.setMini(this.settings.mini, true);
    this.layout();
    this.log.add({ text: this.game.state.time < 60 ? 'Welcome to Dawdlemere. There is no hurry.' : 'Welcome back.', tone: 'gold' });
    requestAnimationFrame(this.frame);
    setInterval(() => !this.stopped && writeSave(this.game.state), 15000);
    setInterval(() => !this.stopped && writeSpare(this.game.state), 600000);
  }

  private show(id: PanelId): void {
    this.open = id;
    this.panelLive = new Live();
    this.panel.replaceChildren(...PANELS[id].build(this.ui, this.panelLive));
    this.panel.scrollTop = 0;
    this.panel.dataset.panel = id;
    this.live.update();
  }

  private setMini(on: boolean, quiet = false): void {
    this.settings.mini = on;
    this.root.classList.toggle('mini', on);
    if (!quiet || on) setMiniWindow(on);
    saveSettings(this.settings);
    this.layout();
  }

  private layout = (): void => {
    const { clientWidth: w, clientHeight: h } = document.documentElement;
    const { mini } = this.settings;
    const narrow = !mini && w < NARROW;
    this.root.classList.toggle('narrow', narrow);
    if (mini) this.stage.fit(w - 8, h - 122);
    else if (narrow) this.stage.fit(w - 8, h * 0.6);
    else this.root.style.setProperty('--left', `${this.stage.fit(w - PANEL_WIDTH - 24, h - BELOW_STAGE)}px`);
  };

  private readonly frame = (now: number): void => {
    if (this.stopped) return;
    requestAnimationFrame(this.frame);
    // This kind of picture needs no more than 25 frames a second, and fewer when the work is in another window.
    const gap = this.settings.calm ? 120 : document.hasFocus() ? 39 : 64;
    const passed = now - this.drawn;
    if (passed < gap) return;
    this.drawn = now;
    this.scene.calm = this.settings.calm;
    this.scene.showing = this.open === 'village' && !this.settings.mini ? 'village' : 'hero';
    this.scene.update(Math.min(0.1, passed / 1000));
    this.scene.draw();
    if (now - this.told < 160) return;
    this.told = now;
    this.live.update();
    this.panelLive.update();
    sweepTooltip();
    const { task, act } = this.game.state;
    this.music.enter(this.scene.showing === 'village' ? 'village' : (ROOMS[roomFor(task, act.step)]?.look ?? ''));
  };
  private told = 0;

  private listen(press: (n: number) => void): void {
    addEventListener('resize', this.layout);
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => this.sound.unlock(), { capture: true });
    addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const at = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) return;
      if (e.key >= '1' && e.key <= '7') press(Number(e.key) - 1);
      else if (e.key === ' ') {
        // Space raises the shield, whatever button was pressed last.
        e.preventDefault();
        press(0);
      } else if (e.key === 'Escape') this.setMini(false);
    });
    const keep = (): void => {
      if (!this.stopped) writeSave(this.game.state);
    };
    addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', () => document.hidden && keep());
    addEventListener('dawdlemere-stop', () => {
      this.stopped = true;
      this.clock.stop();
    });
  }
}

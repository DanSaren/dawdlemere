import { Music } from '../audio/music.ts';
import { Sound } from '../audio/sound.ts';
import { Clock } from '../clock.ts';
import { button, el, Live } from '../core/dom.ts';
import { BUILDINGS } from '../game/content/village.ts';
import { canWear } from '../game/derive.ts';
import type { Game } from '../game/game.ts';
import { gesture } from '../game/systems/deeds.ts';
import { isUpgrade } from '../game/systems/loot.ts';
import { canBuild, isKnown } from '../game/systems/trade.ts';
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
import { bagPanel } from './panels/bag.ts';
import { journalPanel } from './panels/journal.ts';
import { mapPanel, showPlace } from './panels/map.ts';
import { showPage } from './panels/parts.ts';
import { settingsPanel } from './panels/settings.ts';
import { showSkill, skillsPanel } from './panels/skills.ts';
import { showBuilding, villagePanel } from './panels/village.ts';
import { Pipe, pipeButton } from './pipe.ts';
import { Stage } from './stage.ts';
import { sweepTooltip } from './tooltip.ts';
import { tell } from './words.ts';

interface Panel {
  readonly name: string;
  readonly icon: SpriteName;
  readonly build: PanelBuilder;
  /** Points at something inside, before the panel opens. */
  readonly show?: (what: string) => void;
  /** Whether something in there is waiting for the player. */
  readonly calls?: (game: Game) => boolean;
}
const PANELS: Record<PanelId, Panel> = {
  map: { name: 'Map', icon: 'map', build: mapPanel, show: showPlace },
  bag: {
    name: 'Inventory',
    icon: 'pack',
    build: bagPanel,
    show: (page) => showPage('bag', page),
    calls: (g) => g.state.bag.some((i) => canWear(g.derived.levels, i) && isUpgrade(g, i)),
  },
  skills: {
    name: 'Skills',
    icon: 'tools',
    build: skillsPanel,
    show: showSkill,
    calls: (g) => g.state.patches.some((p, i) => p.crop >= 0 && p.grown >= 1 && i < g.derived.patches),
  },
  village: {
    name: 'Village',
    icon: 'house',
    build: villagePanel,
    show: showBuilding,
    calls: (g) => BUILDINGS.some((b) => isKnown(g, b.id) && canBuild(g, b.id)),
  },
  journal: {
    name: 'Journal',
    icon: 'book',
    build: journalPanel,
    show: (page) => showPage('journal', page),
    calls: (g) => g.state.map !== null,
  },
  settings: { name: 'Settings', icon: 'cog', build: settingsPanel },
};
/** Fingers remember. */
const CODE = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight';
const PANEL_WIDTH = 430;
const BELOW_STAGE = 300;
const NARROW = 820;
/** A crash or a power cut costs no more than this. */
const SAVE_EVERY = 5000;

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
  readonly scene: Scene;
  private readonly clock: Clock;
  private readonly panel = el('div', 'panel-body');
  private readonly root: HTMLElement;
  private readonly pipe: Pipe;
  private open: PanelId = 'map';
  private stopped = false;
  private drawn = 0;

  constructor(root: HTMLElement, game: Game, atlas: Atlas) {
    this.root = root;
    this.game = game;
    const ui: Ui = {
      game,
      settings: this.settings,
      open: (id, what) => {
        if (what) PANELS[id].show?.(what);
        this.show(id);
      },
      say: (text) => this.stage.say(text),
      click: () => this.sound.click(),
      note: (n) => this.sound.note(n),
    };
    this.pipe = new Pipe(ui, this.live);
    this.stage = new Stage(ui, this.live, () => this.setMini(!this.settings.mini), this.pipe.node);
    this.scene = new Scene(this.stage.canvas, atlas, game);
    this.stage.attach(this.scene);
    this.scene.visit = (id) => ui.open('village', id);
    this.stage.villageShown = () => this.scene.showing === 'village';
    const abilities = abilityBar(ui, this.live);
    abilities.node.append(pipeButton(ui, this.live, () => this.pipe.toggle()));

    const tabs = el('nav', 'tabs');
    for (const [id, p] of Object.entries(PANELS) as [PanelId, Panel][]) {
      const b = button(
        '',
        () => {
          this.sound.click();
          this.show(id);
        },
        icon(p.icon),
        el('span', '', p.name),
      );
      const { calls } = p;
      if (calls) b.append(this.live.show(el('i', 'call'), () => this.open !== id && calls(game)));
      b.setAttribute('aria-label', p.name);
      this.live.toggle(b, 'on', () => this.open === id);
      tabs.append(b);
    }
    const left = el('div', 'left', this.stage.node, el('section', 'hud', ...hud(ui, this.live), abilities.node), this.log.node);
    root.replaceChildren(left, el('aside', 'side', tabs, this.panel));
    root.removeAttribute('aria-busy');

    this.ui = ui;
    this.clock = new Clock(game);
    game.on((e) => {
      const { line, banner } = tell(e);
      if (e.type === 'region') showPlace(`field-${e.region * 3 + 4}`);
      if (e.type === 'opened') showPlace(`field-${e.field + 1}`);
      if (e.type === 'key') showPlace(`hall-${e.region + 1}`);
      if (line) this.log.add(line, e.type === 'made' || e.type === 'harvest' ? e.count : 1);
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
    this.show('map');
    this.setMini(this.settings.mini, true);
    this.layout();
    this.log.add({
      text: this.game.state.time < 60 ? 'Welcome to Dawdlemere. There is no hurry.' : 'Welcome back. Everything is as you left it.',
      tone: 'gold',
    });
    this.catchUp();
    requestAnimationFrame(this.frame);
    setInterval(() => !this.stopped && writeSave(this.game.state), SAVE_EVERY);
    setInterval(() => !this.stopped && writeSpare(this.game.state), 600000);
  }

  /** Somebody from before 2.5.0 has learned a good deal without having been told. */
  private catchUp(): void {
    const { state, derived } = this.game;
    if (state.marks.along) return;
    state.marks.along = 1;
    if (derived.talents.size)
      this.log.add({
        text: `All that practice was good for more than you thought: you know ${derived.talents.size} tricks of the trade. Look under Skills, along the way.`,
        icon: 'star',
        tone: 'gold',
      });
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
    // Every second picture of a screen with sixty, every third when the work is in another window: even steps
    // look smoother than more but uneven ones.
    const gap = this.settings.calm ? 120 : document.hasFocus() ? 30 : 46;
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
    for (const type of ['pointerdown', 'keydown'])
      addEventListener(
        type,
        () => {
          this.sound.unlock();
          this.game.touch();
        },
        { capture: true },
      );
    const recent: string[] = [];
    addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const at = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) return;
      recent.push(e.key);
      if (recent.length > 8) recent.shift();
      if (recent.join(' ') === CODE) gesture(this.game, 'code');
      if (this.pipe.open && e.key >= '1' && e.key <= '5') this.pipe.press(Number(e.key));
      else if (/^\d$/.test(e.key)) press((Number(e.key) + 9) % 10);
      else if (e.key.toLowerCase() === 'p') this.pipe.toggle();
      else if (e.key === ' ') {
        // Space raises the shield, whatever button was pressed last.
        e.preventDefault();
        press(0);
      } else if (e.key === 'Escape') {
        if (this.pipe.open) this.pipe.toggle(false);
        else this.setMini(false);
      }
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

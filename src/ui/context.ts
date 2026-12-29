import type { Live } from '../core/dom.ts';
import type { Game } from '../game/game.ts';
import type { Settings } from '../platform/settings.ts';

export type PanelId = 'map' | 'bag' | 'skills' | 'village' | 'journal' | 'settings';

/** What every part of the interface may use. */
export interface Ui {
  readonly game: Game;
  readonly settings: Settings;
  /** Opens a panel, and in it whatever `show` names: a place, a skill, a building or a page. */
  open(panel: PanelId, show?: string): void;
  say(text: string): void;
  click(): void;
  /** One note of the pipe, from 1 to 5. */
  note(n: number): void;
}
export type PanelBuilder = (ui: Ui, live: Live) => HTMLElement[];

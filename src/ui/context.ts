import type { Live } from '../core/dom.ts';
import type { Game } from '../game/game.ts';
import type { Settings } from '../platform/settings.ts';

export type PanelId = 'world' | 'hero' | 'work' | 'village' | 'book' | 'settings';

/** What every part of the interface may use. */
export interface Ui {
  readonly game: Game;
  readonly settings: Settings;
  open(panel: PanelId): void;
  say(text: string): void;
  click(): void;
}
export type PanelBuilder = (ui: Ui, live: Live) => HTMLElement[];

import { button, el, type Live } from '../core/dom.ts';
import { SONG_IDS, SONGS } from '../game/content/secrets.ts';
import { hasPipe, play } from '../game/systems/magic.ts';
import type { Ui } from './context.ts';
import { icon } from './icon.ts';

/** The reed pipe: five notes over the picture, for songs that do things. */
export class Pipe {
  readonly node: HTMLElement;
  private readonly staff = el('div', 'notes staff');
  private readonly ui: Ui;
  private notes = '';
  private quiet = 0;

  constructor(ui: Ui, live: Live) {
    this.ui = ui;
    const { state } = ui.game;
    const keys = el('div', 'pipe-keys');
    for (let n = 1; n <= 5; n++) keys.append(button(`reed n${n}`, () => this.press(n), String(n)));
    const known = live.part(
      () => state.songs.join(),
      () =>
        SONG_IDS.filter((id) => state.songs.includes(id)).map((id) =>
          el('small', '', `${SONGS[id].name}  ${[...SONGS[id].notes].join(' ')}`),
        ),
      'pipe-songs',
    );
    this.node = el(
      'div',
      'pipe',
      this.staff,
      keys,
      known,
      button('close', () => this.toggle(false), 'Put it away'),
    );
    this.node.hidden = true;
  }

  get open(): boolean {
    return !this.node.hidden;
  }
  toggle(on = !this.open): void {
    if (on && !hasPipe(this.ui.game)) return;
    this.node.hidden = !on;
    this.clear();
  }

  press(n: number): void {
    const { ui } = this;
    ui.note(n);
    if (this.notes.length >= 5) this.clear();
    this.notes += n;
    this.staff.append(el('i', `n${n}`, String(n)));
    clearTimeout(this.quiet);
    this.quiet = window.setTimeout(() => this.clear(), 4000);
    if (this.notes.length < 5) return;
    const id = play(ui.game, this.notes);
    if (!id) return ui.say('A nice tune. Nothing happens.');
    const rest = ui.game.state.rests[id] ?? 0;
    if (rest < SONGS[id].rest - 1) ui.say(`${SONGS[id].name}. It needs a rest first.`);
  }

  private clear(): void {
    this.notes = '';
    this.staff.replaceChildren();
  }
}
export const pipeButton = (ui: Ui, live: Live, press: () => void): HTMLElement =>
  live.show(button('slot ability pipe-button', press, icon('pipe'), el('kbd', '', 'P')), () => hasPipe(ui.game));

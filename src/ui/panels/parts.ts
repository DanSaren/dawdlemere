import { button, el, type Live } from '../../core/dom.ts';
import { type Item, KIND } from '../../game/content/items.ts';
import { itemWorth } from '../../game/derive.ts';
import type { Game } from '../../game/game.ts';
import type { SpriteName } from '../../scene/atlas.ts';
import { itemSprite } from '../../scene/look.ts';
import type { Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { itemLines, itemName, rarityOf } from '../words.ts';

export const heading = (text: string, ...extra: (Node | string)[]): HTMLElement => el('header', 'heading', el('h2', '', text), ...extra);
export const note = (text: string): HTMLElement => el('p', 'note', text);

/** Pages within a panel. The chosen one is remembered while the game is open. */
const chosen = new Map<string, string>();
export function pages(ui: Ui, live: Live, id: string, list: Record<string, (live: Live) => (Node | string)[]>): HTMLElement[] {
  const names = Object.keys(list);
  const now = (): string => chosen.get(id) ?? (names[0] as string);
  const strip = el('nav', 'strip');
  for (const name of names) {
    const b = button(
      '',
      () => {
        chosen.set(id, name);
        ui.click();
        live.update();
      },
      name,
    );
    live.toggle(b, 'on', () => now() === name);
    strip.append(b);
  }
  return [strip, live.part(now, (inner) => (list[now()] as (live: Live) => (Node | string)[])(inner), 'page')];
}
export const showPage = (id: string, name: string): void => void chosen.set(id, name);

/** Everything there is to know about a piece of gear, compared with what is worn. */
export function itemCard(game: Game, item: Item, compare = true): HTMLElement[] {
  const card = [
    el('b', `r${item.rarity}`, itemName(item)),
    el('small', '', rarityOf(item)),
    ...itemLines(item).map((l) => el('span', `line-${l.kind}`, l.text)),
  ];
  const worn = game.state.gear[KIND[item.kind].slot];
  if (compare && worn !== item) {
    const change = worn ? itemWorth(item) / itemWorth(worn) - 1 : 1;
    card.push(
      worn
        ? el(
            'span',
            change >= 0 ? 'good' : 'bad',
            Math.abs(change) < 0.005
              ? 'As good as what you wear'
              : `${Math.abs(Math.round(change * 100))}% ${change > 0 ? 'better' : 'worse'} than what you wear`,
          )
        : el('span', 'good', 'You wear nothing there yet'),
    );
  }
  return card;
}

export function slot(item: Item | undefined, empty?: SpriteName): HTMLButtonElement {
  const b = button(`slot${item ? ` q${item.rarity}` : ''}`, () => {});
  if (item) {
    b.append(icon(itemSprite(item)));
    b.setAttribute('aria-label', itemName(item));
    if (item.locked) b.append(el('span', 'pin'));
  } else if (empty) {
    const ghost = icon(empty);
    ghost.classList.add('ghost');
    b.append(ghost);
  }
  return b;
}

export function stars(count: number, of = 5): HTMLElement {
  const row = el('span', 'stars');
  for (let i = 0; i < of; i++) {
    const s = icon('star', 1);
    if (i >= count) s.classList.add('ghost');
    row.append(s);
  }
  return row;
}

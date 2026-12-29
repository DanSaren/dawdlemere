import { button, el, type Live } from '../../core/dom.ts';
import { short } from '../../core/format.ts';
import { type Item, KIND } from '../../game/content/items.ts';
import { materialName } from '../../game/content/materials.ts';
import { LESSONS, lessonStep } from '../../game/content/tiers.ts';
import { isMage, itemNeeds, itemWorth } from '../../game/derive.ts';
import type { Game } from '../../game/game.ts';
import type { Task } from '../../game/state.ts';
import { type Price, stock } from '../../game/systems/growth.ts';
import { otherWay } from '../../game/systems/loot.ts';
import type { SpriteName } from '../../scene/atlas.ts';
import { itemSprite, sprite } from '../../scene/look.ts';
import type { Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { itemLines, itemName, needWords, rarityOf } from '../words.ts';

export const heading = (text: string, ...extra: (Node | string | null)[]): HTMLElement =>
  el('header', 'heading', el('h2', '', text), ...extra);
export const note = (text: string): HTMLElement => el('p', 'note', text);
/** A sheet of paper, for whatever is being looked at. */
export const paper = (name: string, ...children: (Node | string | null | false)[]): HTMLElement =>
  el('article', `paper ${name}`, ...children);

export const sameTask = (a: Task, b: Task): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Gives the hero a new task, or says why not. */
export function send(ui: Ui, task: Task): boolean {
  const { game } = ui;
  ui.click();
  if (sameTask(game.state.task, task)) return true;
  const no = game.refusal(task);
  if (no) ui.say(`${no}.`);
  return !no && game.setTask(task);
}

/** Pages within a panel, as a row of pictures. The chosen one is remembered while the game is open. */
const chosen = new Map<string, string>();
export type Page = readonly [face: SpriteName, build: (live: Live) => (Node | string | null)[]];
export function pages(ui: Ui, live: Live, id: string, list: Record<string, Page>): HTMLElement[] {
  const names = Object.keys(list);
  const now = (): string => {
    const name = chosen.get(id);
    return name && list[name] ? name : (names[0] as string);
  };
  const strip = el('nav', 'strip pages');
  for (const name of names) {
    const b = button(
      '',
      () => {
        chosen.set(id, name);
        ui.click();
        live.update();
      },
      icon((list[name] as Page)[0], names.length > 5 ? 1 : 2),
      el('span', '', name),
    );
    b.setAttribute('aria-label', name);
    live.toggle(b, 'on', () => now() === name);
    strip.append(b);
  }
  return [strip, live.part(now, (inner) => (list[now()] as Page)[1](inner).filter((x) => x !== null), 'page')];
}
export const showPage = (id: string, name: string): void => void chosen.set(id, name);

/** Everything there is to know about a piece of gear, compared with what is worn. */
export function itemCard(game: Game, item: Item, compare = true): HTMLElement[] {
  const needs = itemNeeds(item);
  const card = [
    el('b', `r${item.rarity}`, itemName(item)),
    el('small', '', rarityOf(item)),
    ...itemLines(item).map((l) => el('span', `line-${l.kind}`, l.text)),
  ];
  if (needs) card.push(el('span', game.derived.levels[needs.skill] >= needs.level ? 'faint' : 'bad', needWords(needs)));
  const worn = game.state.gear[KIND[item.kind].slot];
  if (compare && worn !== item) {
    const mage = isMage(game.state);
    const change = worn ? itemWorth(item, mage) / itemWorth(worn, mage) - 1 : 1;
    if (otherWay(game, item))
      card.push(
        el(
          'span',
          'faint',
          item.kind === 'staff' ? 'Another way to fight: from afar, in cloth' : 'Another way to fight: up close, in metal',
        ),
      );
    else
      card.push(
        worn
          ? el(
              'span',
              change >= 0 ? 'good' : 'bad',
              Math.abs(change) < 0.005
                ? 'As good as what you wear'
                : change > 3
                  ? 'Far better than what you wear'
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
    if (item.enchant) b.classList.add('glows');
    if (item.locked) b.append(el('span', 'pin'));
  } else if (empty) {
    const ghost = icon(empty);
    ghost.classList.add('ghost');
    b.append(ghost);
  }
  return b;
}

/** A picture to press, with a number in the corner: the building block of most panels. */
export function tile(face: SpriteName, name: string, press: () => void, ...extra: (Node | null)[]): HTMLButtonElement {
  const b = button('slot tile', press, icon(face), ...extra);
  b.setAttribute('aria-label', name);
  return b;
}
export const counter = (live: Live, read: () => number, name = 'count'): HTMLElement =>
  live.text(() => (read() > 0 ? short(read()) : ''), name);

/** How much there is still to learn from something, as a coloured pip. */
export function pip(live: Live, share: () => number): HTMLElement {
  const dot = el('i', 'lesson');
  live.watch(
    () => lessonStep(share()),
    (step) => (dot.className = `lesson l${step}`),
  );
  return dot;
}
export const lessonWords = (share: number): HTMLElement => el('span', `l${lessonStep(share)}`, LESSONS[lessonStep(share)] as string);

/** What something costs, each part in red while it is missing: what there is, out of what it takes. */
export function price(ui: Ui, live: Live, { gold, goods }: Price): HTMLElement {
  const { game } = ui;
  const row = el('div', 'price');
  const part = (face: SpriteName, name: string, need: number, have: () => number): void => {
    const cost = tip(
      el(
        'span',
        'cost',
        icon(face, 1),
        live.text(() => `${short(Math.min(have(), need))}/${short(need)}`),
      ),
      () => [`${short(need)} ${name}. You have ${short(have())}.`],
    );
    live.toggle(cost, 'short', () => have() < need);
    row.append(cost);
  };
  if (gold) part('coin', 'gold', gold, () => game.state.gold);
  for (const { id, count } of goods) part(sprite(id), materialName(id, count).toLowerCase(), count, () => stock(game, id));
  return row;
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
/** A line with a small picture in front of it. */
export const fact = (face: SpriteName, ...text: (Node | string)[]): HTMLElement =>
  el('div', 'fact', icon(face, 1), el('span', '', ...text));
export function dark(face: HTMLElement, unknown = true): HTMLElement {
  face.classList.toggle('unknown', unknown);
  return face;
}

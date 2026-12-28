import { button, el, type Live } from '../../core/dom.ts';
import { percent, short, span } from '../../core/format.ts';
import { materialName } from '../../game/content/materials.ts';
import { BUILDINGS, type Building, FESTIVAL_PERKS, LANTERN_BONUS } from '../../game/content/village.ts';
import {
  affordable,
  buildingPrice,
  buyBuilding,
  buyPerk,
  buyWork,
  earnedFor,
  has,
  holdFestival,
  lanternsWaiting,
  nextWork,
} from '../../game/systems/trade.ts';
import { sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { heading, note, pages } from './parts.ts';

let amount: 1 | 10 | 0 = 1;

function workButton(ui: Ui, live: Live, id: string): HTMLElement {
  const { game } = ui;
  const owned = (): number => game.state.buildings[id] ?? 0;
  return live.part(
    () => `${game.state.works[id] ?? 0}/${owned() >= (nextWork(game, id)?.at ?? 0)}`,
    (inner) => {
      const order = nextWork(game, id);
      if (!order) return el('small', 'faint', 'Every improvement made');
      if (owned() < order.at)
        return inner.bar(
          'slim',
          () => owned() / order.at,
          () => `${order.name} at ${order.at}`,
        );
      const gold = el('span', 'cost', icon('coin', 1), short(order.gold));
      const stuff = el('span', 'cost', icon(sprite(order.material), 1), String(order.count));
      inner.toggle(gold, 'short', () => game.state.gold < order.gold);
      inner.toggle(stuff, 'short', () => !has(game, order.material, order.count));
      const b = tip(
        button(
          'improve',
          () => {
            if (buyWork(game, id)) ui.click();
            live.update();
          },
          el('span', '', order.name),
          el('span', 'costs', gold, stuff),
        ),
        () => [
          el('b', '', order.name),
          'Doubles what each one earns',
          el(
            'small',
            '',
            `${short(order.gold)} gold and ${order.count} ${materialName(order.material).toLowerCase()}. You have ${short(game.state.bank[order.material] ?? 0)}.`,
          ),
        ],
      );
      return inner.enable(b, () => game.state.gold >= order.gold && has(game, order.material, order.count));
    },
  );
}

function buildingRow(ui: Ui, live: Live, b: Building): HTMLElement {
  const { game } = ui;
  const count = (): number => (amount === 0 ? Math.max(1, affordable(game, b.id)) : amount);
  const price = live.text(() => short(buildingPrice(game, b.id, count())));
  const buy = live.enable(
    button(
      'buy',
      () => {
        if (buyBuilding(game, b.id, count())) ui.click();
        live.update();
      },
      live.text(() => `Buy ${count()}`),
      el('span', 'cost', icon('coin', 1), price),
    ),
    () => game.state.gold >= buildingPrice(game, b.id, count()),
  );
  tip(buy, () => {
    const pay = buildingPrice(game, b.id) / (game.derived.rates[b.id] as number);
    return [`One more earns ${short(game.derived.rates[b.id] as number, 1)} a second`, el('small', '', `Paid back after ${span(pay)}`)];
  });
  return el(
    'article',
    'row building',
    tip(
      el(
        'div',
        'plate big',
        icon(sprite(b.id)),
        live.text(() => game.state.buildings[b.id] ?? 0, 'count'),
      ),
      () => [el('b', '', b.name), el('small', 'quote', b.text)],
    ),
    el(
      'div',
      'grow',
      el('b', '', b.name),
      live.text(() => `${short((game.derived.rates[b.id] as number) * (game.state.buildings[b.id] ?? 0), 1)} gold a second`, 'faint'),
      workButton(ui, live, b.id),
    ),
    buy,
  );
}

function buildingsPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  // Everything owned, the next one, and the shape of the one after that.
  const reach = (): number => {
    let top = 0;
    BUILDINGS.forEach((b, i) => {
      if (game.state.buildings[b.id] || game.state.earned >= b.price * 0.6) top = i;
    });
    return top;
  };
  const pick = el('div', 'strip small');
  for (const n of [1, 10, 0] as const) {
    const b = button(
      '',
      () => {
        amount = n;
        ui.click();
        live.update();
      },
      n ? `Buy ${n}` : 'Buy most',
    );
    live.toggle(b, 'on', () => amount === n);
    pick.append(b);
  }
  return [
    heading(
      'Dawdlemere',
      live.text(() => `${short(game.derived.rate, 1)} gold a second`, 'faint'),
    ),
    pick,
    live.part(
      reach,
      (inner) => {
        const top = reach();
        const rows = BUILDINGS.slice(0, top + 2).map((b, i) => {
          if (i <= top) return buildingRow(ui, inner, b);
          const face = icon(sprite(b.id));
          face.classList.add('unknown');
          return el(
            'article',
            'row building closed',
            el('div', 'plate big', face),
            el('div', 'grow', el('b', '', 'Someone is asking about a plot'), el('small', '', `They will want ${short(b.price)} gold`)),
          );
        });
        return rows;
      },
      'stack',
    ),
  ];
}

function festivalPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const waiting = (): number => lanternsWaiting(game);
  let sure = 0;
  const hold = button('gold wide', () => {
    if (sure && Date.now() - sure < 5000) {
      sure = 0;
      holdFestival(game);
    } else sure = Date.now();
    ui.click();
    live.update();
  });
  live.watch(
    () =>
      waiting() < 1
        ? 'Not enough lanterns yet'
        : sure && Date.now() - sure < 5000
          ? 'Sure? The village starts over'
          : `Hold the festival: ${short(waiting())} lantern${waiting() === 1 ? '' : 's'}`,
    (text) => (hold.textContent = text),
  );
  live.enable(hold, () => waiting() > 0);
  return [
    heading(
      'Lantern Festival',
      live.text(() => `${short(state.lanterns)} lit`, 'faint'),
    ),
    note(
      `Everyone puts their savings into one evening. Gold, buildings and improvements start over. The hero keeps everything, and every lantern ever lit makes the village earn ${percent(LANTERN_BONUS)} more, for good.`,
    ),
    live.bar(
      'gold',
      () => {
        const from = earnedFor(waiting());
        return (state.earned - from) / (earnedFor(waiting() + 1) - from);
      },
      () => `Next lantern at ${short(earnedFor(waiting() + 1))} earned`,
    ),
    hold,
    heading(
      'Wishes',
      live.text(() => `${short(state.lanterns - state.spent)} to spend`, 'faint'),
    ),
    ...FESTIVAL_PERKS.map((p) =>
      live.part(
        () => (state.perks.includes(p.id) ? 1 : 0),
        (inner) => {
          const owned = state.perks.includes(p.id);
          const b = button(
            'buy',
            () => {
              if (buyPerk(game, p.id)) ui.click();
              live.update();
            },
            ...(owned ? ['Granted'] : [el('span', 'cost', icon('lantern', 1), String(p.price))]),
          );
          inner.enable(b, () => !owned && state.lanterns - state.spent >= p.price);
          return el('article', `row${owned ? ' here' : ''}`, el('div', 'grow', el('b', '', p.name), el('small', '', p.text)), b);
        },
      ),
    ),
  ];
}

export const villagePanel: PanelBuilder = (ui, live) =>
  pages(ui, live, 'village', { Buildings: (l) => buildingsPage(ui, l), Festival: (l) => festivalPage(ui, l) });

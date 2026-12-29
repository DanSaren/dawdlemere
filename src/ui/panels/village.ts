import { button, el, type Live } from '../../core/dom.ts';
import { percent, short, span } from '../../core/format.ts';
import { materialId, materialName } from '../../game/content/materials.ts';
import { BUILDINGS, type Building, festivalLanterns, LANTERN_BONUS, SUPPLIED, WISHES } from '../../game/content/village.ts';
import { canPay, stock } from '../../game/systems/growth.ts';
import { build, buyWish, canBuild, festivalPrice, holdFestival, isKnown, nextLevel } from '../../game/systems/trade.ts';
import { sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { region } from '../words.ts';
import { dark, fact, heading, note, paper, price } from './parts.ts';

let picked = 'beehive';
export function showBuilding(id: string): void {
  if (id === 'festival' || BUILDINGS.some((b) => b.id === id)) picked = id;
}

function house(ui: Ui, live: Live, b: Building, index: number): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const level = (): number => state.buildings[b.id] ?? 0;
  const crop = materialId('crop', index);
  const fed = (): boolean => (state.supply[b.id] ?? 0) > 0;
  const box = Object.assign(el('input'), { type: 'checkbox', checked: state.feed[b.id] !== false });
  box.addEventListener('change', () => (state.feed[b.id] = box.checked));
  return [
    el(
      'div',
      'house',
      el('div', 'plate big', icon(sprite(b.id))),
      el(
        'div',
        'grow',
        el('h2', '', b.name),
        el('small', 'quote', b.text),
        live.text(() => (level() ? `Level ${level()}` : 'Not built yet')),
      ),
    ),
    el(
      'div',
      'facts',
      fact(
        'coin',
        live.text(() => `${short((game.derived.rates[b.id] as number) * 60 * Math.max(1, level()), 1)} gold a minute`),
      ),
      fact(
        'arrow',
        live.text(() => `+${percent(level() ? (game.derived.gifts[b.id] as number) : b.gift.per, 1)} ${b.gift.text}`),
      ),
      ...(b.id === 'plot'
        ? [
            fact(
              'skill-farm',
              live.text(() => `${game.derived.patches} patches dug, another every 5 levels`),
            ),
          ]
        : []),
    ),
    live.show(
      el(
        'div',
        'supply',
        icon(sprite(crop)),
        el(
          'div',
          'grow',
          live.text(
            () =>
              fed()
                ? `Well supplied for another ${span((state.supply[b.id] ?? 0) + (state.feed[b.id] === false ? 0 : stock(game, crop) * 120))}`
                : `Runs on ${materialName(crop).toLowerCase()}, and there is none`,
            '',
          ),
          el('small', '', `Fed, it makes ${SUPPLIED.gold} times the gold and half as much more of the rest`),
        ),
        el('label', 'check', box, 'Feed'),
      ),
      () => level() > 0,
    ),
    live.part(
      () => `${level()}/${game.derived.bells}/${state.wishes.length}`,
      (inner) => {
        const order = nextLevel(game, b.id);
        if (!order) {
          const bell = REGION_BELL(game.derived.bells);
          return note(
            bell
              ? `It cannot grow any further until the ${bell} rings again.`
              : 'There is nothing left to add. The neighbours come to look at it.',
          );
        }
        return el(
          'div',
          'order',
          el(
            'div',
            'grow',
            el('b', '', order.part ? `Level ${order.level}: ${order.part}` : `Level ${order.level}`),
            price(ui, inner, order),
          ),
          inner.enable(
            button(
              'gold',
              () => {
                if (build(game, b.id)) ui.click();
                live.update();
              },
              level() ? 'Improve' : 'Build',
            ),
            () => canPay(game, order),
          ),
        );
      },
    ),
  ];
}
const REGION_BELL = (bells: number): string | null => (bells < 5 ? region(bells).dungeon.boss.bell : null);

function festival(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  return [
    el(
      'div',
      'house',
      el('div', 'plate big', icon('lantern', 4)),
      el(
        'div',
        'grow',
        el('h2', '', 'Lantern Festival'),
        el('small', '', 'Everybody brings something. Lanterns go out on the mere, and each one stays lit for good.'),
      ),
    ),
    el(
      'div',
      'facts',
      fact(
        'lantern',
        live.text(() => `${short(state.lanterns)} lit. The village earns ${percent(state.lanterns * LANTERN_BONUS)} more`),
      ),
      fact(
        'star',
        live.text(() =>
          state.buffs.festival
            ? `Still in good spirits: 20% more experience for ${span(state.buffs.festival)}`
            : 'A festival puts everyone in good spirits: 20% more experience for half an hour',
        ),
      ),
    ),
    live.part(
      () => state.counts.festivals,
      (inner) => {
        const order = festivalPrice(game);
        const n = festivalLanterns(state.counts.festivals);
        return el(
          'div',
          'order',
          el('div', 'grow', el('b', '', `For ${n} lanterns`), price(ui, inner, order)),
          inner.enable(
            button(
              'gold',
              () => {
                if (holdFestival(game)) ui.click();
                live.update();
              },
              'Hold it',
            ),
            () => canPay(game, order),
          ),
        );
      },
    ),
  ];
}

function wishes(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  return [
    heading(
      'Wishes',
      live.text(() => `${short(state.lanterns - state.spent)} lanterns to spend`, 'faint'),
    ),
    ...WISHES.map((w) =>
      live.part(
        () => (state.wishes.includes(w.id) ? 1 : 0),
        (inner) => {
          const owned = state.wishes.includes(w.id);
          const b = button(
            'buy',
            () => {
              if (buyWish(game, w.id)) ui.click();
              live.update();
            },
            ...(owned ? ['Granted'] : [icon('lantern', 1), String(w.price)]),
          );
          inner.enable(b, () => !owned && state.lanterns - state.spent >= w.price);
          return el('article', `row${owned ? ' here' : ''}`, el('div', 'grow', el('b', '', w.name), el('small', '', w.text)), b);
        },
      ),
    ),
  ];
}

export const villagePanel: PanelBuilder = (ui, live) => {
  const { game } = ui;
  const { state } = game;
  const choose = (id: string) => (): void => {
    picked = id;
    ui.click();
    live.update();
  };
  const grid = el('div', 'houses');
  BUILDINGS.forEach((b) => {
    const known = (): boolean => isKnown(game, b.id);
    const t = button('slot house-tile', () => {
      if (known()) choose(b.id)();
      else ui.say('Nobody has asked for that plot yet. Improve what is there.');
    });
    t.setAttribute('aria-label', b.name);
    t.append(
      live.part(
        () => (known() ? ((state.buildings[b.id] ?? 0) > 0 ? 2 : 1) : 0),
        () => {
          const face = dark(icon(sprite(b.id)), !known());
          if (!state.buildings[b.id]) face.classList.add('faded');
          return face;
        },
        'part',
      ),
      live.text(() => state.buildings[b.id] || '', 'count'),
      live.show(el('span', 'up'), () => known() && canBuild(game, b.id)),
      live.show(icon(sprite('sack'), 1), () => (state.supply[b.id] ?? 0) > 0),
    );
    live.toggle(t, 'on', () => picked === b.id);
    grid.append(tip(t, () => [known() ? b.name : 'Someone may want to build here one day']));
  });
  const party = button(
    'party',
    choose('festival'),
    icon('lantern', 1),
    'Lantern Festival',
    live.show(el('span', 'up'), () => canPay(game, festivalPrice(game))),
  );
  live.toggle(party, 'on', () => picked === 'festival');
  return [
    heading(
      'Dawdlemere',
      live.text(() => `${short(game.derived.rate * 60, 1)} gold a minute`, 'faint'),
    ),
    grid,
    el(
      'div',
      'buttons even',
      party,
      button('', () => ui.open('skills', 'farm'), icon('skill-farm', 1), 'The Field'),
    ),
    live.part(
      () => picked,
      (inner) => {
        const index = BUILDINGS.findIndex((b) => b.id === picked);
        return index < 0
          ? [paper('sheet', ...festival(ui, inner)), ...wishes(ui, inner)]
          : paper('sheet', ...house(ui, inner, BUILDINGS[index] as Building, index));
      },
      'stack',
    ),
  ];
};

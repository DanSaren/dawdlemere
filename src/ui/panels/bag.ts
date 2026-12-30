import { button, el, type Live } from '../../core/dom.ts';
import { percent, short } from '../../core/format.ts';
import { BAG_IDS, BAG_ROOM, BAGS, type Bag, bagSpace } from '../../game/content/bags.ts';
import { ENCHANTS, ROMAN } from '../../game/content/enchants.ts';
import { type Item, KIND, RARITIES, SLOT_NAMES, SLOTS, type Slot } from '../../game/content/items.ts';
import { KIND_NAMES, MATERIAL_KINDS, type MaterialKind, materialId, materialName } from '../../game/content/materials.ts';
import { TIERS } from '../../game/content/tiers.ts';
import { TRINKETS, type Trinket } from '../../game/content/trinkets.ts';
import { canWear, HEART } from '../../game/derive.ts';
import { canPay, stock } from '../../game/systems/growth.ts';
import { bestInBag, isSpare, isUpgrade, salvageOf, sellTrinkets, trinketWorth } from '../../game/systems/loot.ts';
import { enchant, enchantOrder, enchantsFor } from '../../game/systems/magic.ts';
import type { SpriteName } from '../../scene/atlas.ts';
import { sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { portrait } from '../portrait.ts';
import { tip } from '../tooltip.ts';
import { heading, itemCard, note, pages, paper, price, slot } from './parts.ts';

const EMPTY: Record<Slot, SpriteName> = {
  weapon: 'sword-3',
  shield: 'shield-3',
  head: 'helm-3',
  body: 'tunic-3',
  hands: 'gloves-3',
  feet: 'boots-3',
  cloak: 'cloak-3',
  ring: 'ring-3',
  amulet: 'amulet-3',
};
let picked: Item | null = null;

/** The hero, with everything they wear around them. */
function doll(ui: Ui, live: Live, refresh: () => void): HTMLElement {
  const { game } = ui;
  const { state } = game;
  return live.part(
    () => SLOTS.map((s) => `${state.gear[s]?.id ?? 0}${state.gear[s]?.enchant?.id ?? ''}`).join() + (picked?.id ?? ''),
    () => [
      ...SLOTS.map((s) => {
        const item = state.gear[s];
        const b = tip(slot(item, EMPTY[s]), () => (item ? itemCard(game, item, false) : [`${SLOT_NAMES[s]}: nothing yet`]));
        b.classList.add(`at-${s}`);
        if (item && item === picked) b.classList.add('on');
        b.addEventListener('click', () => {
          picked = item && picked !== item ? item : null;
          refresh();
        });
        return b;
      }),
      portrait(state),
    ],
    'doll',
  );
}

function figures(ui: Ui, live: Live): HTMLElement {
  const { game } = ui;
  const d = (): typeof game.derived => game.derived;
  const line = (face: SpriteName, label: string, read: () => string, about: string): HTMLElement =>
    tip(el('div', 'stat', icon(face, 1), el('span', '', label), live.text(read)), () => [about]);
  return el(
    'div',
    'stats',
    line('skill-sword', 'Damage', () => short(d().attack, 1), 'What one ordinary blow or spell does'),
    line(
      'ench-storm',
      'Per second',
      () => short((d().attack / d().swing) * (1 + d().crit * (d().critPower - 1)), 1),
      'Blows only, without abilities and spells',
    ),
    line('skill-guard', 'Guard', () => short(d().guard, 1), 'Softens every hit you take'),
    line('skill-vigor', 'Hearts', () => (d().maxHp / HEART).toFixed(1).replace('.0', ''), 'From Health, bells and heart pieces'),
    line('ench-edge', 'Lucky blow', () => percent(d().crit), `Chance to hit ${game.derived.critPower} times as hard`),
    line('boots-3', 'Swiftness', () => `${d().stats.swift < 0 ? '' : '+'}${percent(d().stats.swift)}`, 'Blows, steps and work'),
    tip(
      el(
        'div',
        'stat',
        icon('skill-magic', 1),
        el('span', '', 'Magic damage'),
        live.text(() => `${d().spellPower < 1 ? '−' : '+'}${percent(Math.abs(d().spellPower - 1))}`),
      ),
      () => [
        'From Magic, staves, robes and pointed hats',
        d().unmetalled < 1
          ? el('span', 'bad', `The metal you wear swallows ${percent(1 - d().unmetalled)} of it`)
          : el('small', '', 'Metal armour would swallow some of it'),
      ],
    ),
    line('ench-luck', 'Luck', () => `+${percent(d().stats.luck)}`, 'More and better finds'),
    line('book', 'Wisdom', () => `+${percent(d().stats.wisdom)}`, 'More experience'),
  );
}

/** The enchantments a piece can carry, as medals to press. */
function weaving(ui: Ui, live: Live, item: Item, refresh: () => void): HTMLElement {
  const { game } = ui;
  const order = enchantOrder(game, item);
  const row = el('div', 'medals');
  for (const id of enchantsFor(item)) {
    const e = ENCHANTS[id];
    const known = game.derived.levels.magic >= e.level;
    const has = item.enchant?.id === id && item.enchant.rank >= order.rank;
    const b = tip(
      button(
        'slot tile',
        () => {
          if (enchant(game, item, id)) ui.click();
          else ui.say(!known ? `Needs Magic ${e.level}.` : has ? 'It already has that.' : 'Not enough gold or runes for that.');
          refresh();
        },
        icon(sprite(e.icon)),
      ),
      () => [
        el('b', '', `${e.name} ${ROMAN[order.rank]}`),
        `${percent(e.per * order.rank, 1)} ${e.text}`,
        known
          ? el('small', '', item.enchant && !has ? `Replaces ${ENCHANTS[item.enchant.id].name}` : 'Stays on the piece')
          : el('span', 'bad', `Needs Magic ${e.level}`),
      ],
    );
    b.classList.toggle('locked', !known);
    b.classList.toggle('on', item.enchant?.id === id);
    live.toggle(b, 'dim', () => !known || has || !canPay(game, order));
    row.append(b);
  }
  return el('div', 'weaving', el('small', '', 'Enchant it'), row, price(ui, live, order));
}

function detail(ui: Ui, live: Live, refresh: () => void): HTMLElement {
  const { game } = ui;
  const { state } = game;
  const key = (): string =>
    `${picked?.id}/${picked?.locked}/${picked?.enchant?.id}${picked?.enchant?.rank}/${game.derived.levels.magic}/${state.bag.length}/${picked && canWear(game.derived.levels, picked)}/${SLOTS.map((s) => state.gear[s]?.id ?? 0)}`;
  return live.part(key, (inner) => {
    const item = picked;
    const worn = item !== null && state.gear[KIND[item.kind].slot] === item;
    if (!item || (!worn && !state.bag.includes(item)))
      return note(
        state.bag.length
          ? 'Press a piece to look at it. A double click puts it on.'
          : 'The bag is empty. Foes, chests and the forge will see to that.',
      );
    const back = salvageOf(game, item)
      .map((x) => `${x.count} ${materialName(x.id, x.count).toLowerCase()}`)
      .join(', ');
    const act = (label: string, run: () => void, about: string, name = ''): HTMLElement =>
      tip(
        button(
          name,
          () => {
            run();
            refresh();
          },
          label,
        ),
        () => [about],
      );
    return paper(
      'detail',
      el('div', 'grow lines', ...itemCard(game, item, !worn)),
      el(
        'div',
        'buttons column',
        worn
          ? act('Take off', () => game.takeOff(KIND[item.kind].slot), 'Puts it in the bag')
          : act(
              'Wear',
              () => {
                if (game.wear(item)) picked = null;
                else ui.say('You do not have the level for that yet.');
              },
              canWear(game.derived.levels, item) ? 'Puts it on' : 'You do not have the level for that yet',
              canWear(game.derived.levels, item) ? 'gold' : '',
            ),
        worn
          ? null
          : act(
              item.locked ? 'Let go' : 'Keep',
              () => {
                item.locked = !item.locked;
              },
              item.locked ? 'May be taken apart again' : 'Never taken apart by accident',
            ),
        worn || item.locked
          ? null
          : act(
              'Salvage',
              () => {
                game.salvage([item]);
                picked = null;
              },
              `Gives ${back || 'nothing'}`,
            ),
      ),
      weaving(ui, inner, item, refresh),
    );
  });
}

/** The bags one has, and the outlines of those still out there, with how far along each is. */
function bagRow(ui: Ui, live: Live): HTMLElement {
  const { state } = ui.game;
  const row = el('div', 'bags');
  for (const id of BAG_IDS) {
    const bag: Bag = BAGS[id];
    const owned = (): boolean => state.bags.includes(id);
    const count = (): string => {
      const [have, need] = bag.progress(state);
      return `${Math.min(have, need)}/${need}`;
    };
    const b = button(
      'slot tile',
      () => {
        ui.click();
        if (owned()) ui.say(bag.text);
        else ui.open(...bag.at);
      },
      icon(sprite(`bag-${id}`)),
      live.text(() => (owned() ? `+${BAG_ROOM}` : count()), 'count'),
    );
    b.setAttribute('aria-label', bag.name);
    live.toggle(b, 'locked', () => !owned());
    row.append(
      tip(b, () => [
        el('b', '', bag.name),
        owned() ? el('small', 'quote', bag.text) : `${bag.how}: ${count()}`,
        el('span', owned() ? 'good' : 'faint', `Room for ${BAG_ROOM} more pieces`),
      ]),
    );
  }
  return row;
}

function gearPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const refresh = (): void => {
    ui.click();
    live.update();
  };
  const bag = live.part(
    () =>
      state.bag.map((i) => `${i.id}${i.locked ? 'l' : ''}${i.enchant?.id ?? ''}${canWear(game.derived.levels, i) ? '' : 'x'}`).join() +
      SLOTS.map((s) => state.gear[s]?.id ?? 0).join() +
      (picked?.id ?? '') +
      state.bags.length,
    () => {
      const cells: HTMLElement[] = state.bag.map((item) => {
        const b = tip(slot(item), () => itemCard(game, item));
        const able = canWear(game.derived.levels, item);
        if (isUpgrade(game, item)) b.append(el('span', able ? 'up' : 'up later'));
        if (!able) b.classList.add('dim');
        if (item === picked) b.classList.add('on');
        b.addEventListener('click', () => {
          picked = picked === item ? null : item;
          refresh();
        });
        b.addEventListener('dblclick', () => {
          if (!game.wear(item)) ui.say('You do not have the level for that yet.');
          picked = null;
          refresh();
        });
        return b;
      });
      while (cells.length < bagSpace(state)) cells.push(el('div', 'slot empty'));
      return cells;
    },
    'bag',
  );
  const best = live.enable(
    button(
      '',
      () => {
        for (const item of bestInBag(game)) game.wear(item);
        picked = null;
        refresh();
      },
      'Wear the best',
    ),
    () => state.bag.some((i) => isUpgrade(game, i) && canWear(game.derived.levels, i)),
  );
  const spare = (): Item[] => state.bag.filter((i) => !i.locked && !i.unique && isSpare(game, i));
  const melt = tip(
    live.enable(
      button(
        '',
        () => {
          game.salvage(spare());
          picked = null;
          refresh();
        },
        'Salvage the rest',
      ),
      () => spare().length > 0,
    ),
    () => ['Takes apart everything that is no better than what you wear. Kept and legendary pieces stay.'],
  );
  const auto = el('select');
  [
    'Keep everything I find',
    ...RARITIES.slice(0, 3).map((r) => `Salvage ${r.toLowerCase()}${r === 'Common' ? '' : ' and lesser'} finds`),
  ].forEach((text, i) => auto.append(Object.assign(el('option', '', text), { value: String(i) })));
  auto.value = String(state.options.salvage);
  auto.addEventListener('change', () => (state.options.salvage = Number(auto.value)));
  auto.setAttribute('aria-label', 'New gear that is no upgrade');
  return [
    el('div', 'gear', doll(ui, live, refresh), figures(ui, live)),
    detail(ui, live, refresh),
    heading(
      'Bag',
      live.text(() => `${state.bag.length} / ${bagSpace(state)}`, 'faint'),
    ),
    bagRow(ui, live),
    bag,
    el('div', 'buttons even', best, melt),
    tip(auto, () => ['What happens to new gear that is no better than what you wear']),
  ];
}

function storesPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const shelf = (kind: MaterialKind): HTMLElement => {
    const have = (): number[] => Array.from({ length: TIERS }, (_, t) => t).filter((t) => stock(game, materialId(kind, t)) > 0);
    return live.part(
      () => have().join(),
      (inner) => {
        const tiers = have();
        if (!tiers.length) return null;
        return el(
          'section',
          'shelf',
          el('small', '', KIND_NAMES[kind]),
          el(
            'div',
            'tiles',
            ...tiers.map((t) => {
              const id = materialId(kind, t);
              return tip(
                el(
                  'div',
                  'slot',
                  icon(sprite(id)),
                  inner.text(() => short(stock(game, id)), 'count'),
                ),
                () => [el('b', '', materialName(id)), `You have ${short(stock(game, id))}`, el('small', '', USES[kind])],
              );
            }),
          ),
        );
      },
    );
  };
  return [heading('Stores'), note('Kept at home, and always at hand.'), ...MATERIAL_KINDS.map(shelf)];
}
const USES: Record<MaterialKind, string> = {
  log: 'For building, smelting, tools and staves',
  ore: 'Two of these and a log make a bar',
  bar: 'For gear, tools and building',
  hide: 'For light armour, gloves, boots and cloaks',
  rune: 'For casting with a staff, enchanting, brewing, staves and robes',
  fish: 'For cooking',
  meal: 'Eaten when hurt, and brought to festivals',
  crop: 'Feeds a building, fills a flask, or goes to a festival',
  potion: 'Choose under Alchemy which to drink',
};

function pocketsPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const worth = (): number => Object.entries(state.trinkets).reduce((sum, [id, n]) => sum + trinketWorth(id) * n, 0);
  const sell = live.enable(
    button('gold wide', () => {
      const gold = sellTrinkets(game);
      ui.click();
      ui.say(`A magpie pays ${short(gold)} gold for the lot.`);
      live.update();
    }),
    () => worth() > 0,
  );
  live.watch(
    () => (worth() ? `Sell everything for ${short(worth())} gold` : 'Nothing to sell'),
    (text) => (sell.textContent = text),
  );
  return [
    heading('Pockets'),
    note('Small things that foes had on them. The journal remembers each kind, so there is no harm in selling.'),
    live.part(
      () => JSON.stringify(state.trinkets),
      () => {
        const cells: HTMLElement[] = Object.entries(state.trinkets).map(([id, n]) => {
          const t = TRINKETS[id] as Trinket;
          return tip(el('div', 'slot', icon(sprite(`trinket-${id}`)), el('span', 'count', n > 1 ? String(n) : '')), () => [
            el('b', '', t.name),
            el('small', 'quote', t.text),
            `Worth ${short(trinketWorth(id))} gold`,
          ]);
        });
        while (cells.length < 14) cells.push(el('div', 'slot empty'));
        return cells;
      },
      'bag',
    ),
    sell,
  ];
}

export const bagPanel: PanelBuilder = (ui, live) =>
  pages(ui, live, 'bag', {
    Gear: ['skill-guard', (l) => gearPage(ui, l)],
    Stores: ['log-1', (l) => storesPage(ui, l)],
    Pockets: ['trinket-button', (l) => pocketsPage(ui, l)],
  });

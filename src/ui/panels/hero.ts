import { button, el, type Live } from '../../core/dom.ts';
import { percent, short } from '../../core/format.ts';
import { ABILITIES, ABILITY_IDS } from '../../game/content/abilities.ts';
import {
  FITTING_IDS,
  FITTING_MAX,
  FITTING_STEP,
  FITTINGS,
  type Item,
  KIND,
  RARITIES,
  RARITY_BARS,
  SLOTS,
  type Slot,
} from '../../game/content/items.ts';
import { materialName } from '../../game/content/materials.ts';
import { HEART, itemWorth } from '../../game/derive.ts';
import { BAG_SIZE, type Stance } from '../../game/state.ts';
import { buyFitting, has, nextFitting } from '../../game/systems/trade.ts';
import { abilitySprite, sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { heading, itemCard, note, pages, slot } from './parts.ts';

const EMPTY: Record<Slot, Parameters<typeof icon>[0]> = {
  weapon: 'sword-2',
  shield: 'shield-1',
  hood: 'hood-2',
  tunic: 'tunic-2',
  boots: 'boots-2',
  ring: 'ring-2',
  amulet: 'amulet-2',
};
let picked: Item | null = null;

function gearPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const better = (i: Item): boolean => {
    const worn = state.gear[KIND[i.kind].slot];
    return !worn || itemWorth(i) > itemWorth(worn) * 1.005;
  };
  const refresh = (): void => {
    ui.click();
    live.update();
  };
  const worn = live.part(
    () => SLOTS.map((s) => state.gear[s]?.id ?? 0).join(),
    () =>
      SLOTS.map((s) => {
        const item = state.gear[s];
        const b = tip(slot(item, EMPTY[s]), () =>
          item ? itemCard(game, item, false) : [`${s.charAt(0).toUpperCase()}${s.slice(1)}: nothing yet`],
        );
        b.classList.add(`at-${s}`);
        return b;
      }),
    'doll',
  );
  const line = (label: string, read: () => string, about: string): HTMLElement =>
    tip(el('div', 'stat', el('span', '', label), live.text(read)), () => [about]);
  const d = (): typeof game.derived => game.derived;
  const figures = el(
    'div',
    'stats',
    line('Damage', () => short(d().attack, 1), 'What one ordinary blow does'),
    line('Per second', () => short((d().attack / d().swing) * (1 + d().crit * (d().critPower - 1)), 1), 'Blows only, without abilities'),
    line('Guard', () => short(d().guard, 1), 'Softens every hit you take'),
    line('Hearts', () => (d().maxHp / HEART).toFixed(1).replace('.0', ''), 'From Vigor, bells and heart pieces'),
    line('Lucky blow', () => percent(d().crit), `Chance to hit ${game.derived.critPower} times as hard`),
    line('Swiftness', () => `+${percent(d().haste - 1)}`, 'Blows, steps and work'),
    line('Luck', () => `+${percent(d().stats.luck)}`, 'More and better finds'),
    line('Wisdom', () => `+${percent(d().stats.wisdom)}`, 'More experience'),
  );
  const stances: [Stance, string, string][] = [
    ['bold', 'Bold', '10% more damage. Trains Swordplay.'],
    ['even', 'Even', 'Trains Swordplay and Guard alike.'],
    ['wary', 'Wary', '20% more guard. Trains Guard.'],
  ];
  const stance = el('div', 'strip small');
  for (const [id, name, about] of stances) {
    const b = tip(
      button(
        '',
        () => {
          state.stance = id;
          game.changed();
          refresh();
        },
        name,
      ),
      () => [about],
    );
    live.toggle(b, 'on', () => state.stance === id);
    stance.append(b);
  }

  const bagKey = (): string =>
    state.bag.map((i) => `${i.id}${i.locked ? 'l' : ''}`).join() + SLOTS.map((s) => state.gear[s]?.id ?? 0).join() + (picked?.id ?? '');
  const bag = live.part(
    bagKey,
    () => {
      const cells: HTMLElement[] = state.bag.map((item) => {
        const b = tip(slot(item), () => itemCard(game, item));
        if (better(item)) b.append(el('span', 'up'));
        if (item === picked) b.classList.add('on');
        b.addEventListener('click', () => {
          picked = picked === item ? null : item;
          refresh();
        });
        b.addEventListener('dblclick', () => {
          game.wear(item);
          picked = null;
          refresh();
        });
        return b;
      });
      while (cells.length < BAG_SIZE) cells.push(el('div', 'slot empty'));
      return cells;
    },
    'bag',
  );
  const detail = live.part(
    bagKey,
    () => {
      const item = picked;
      if (!item || !state.bag.includes(item))
        return el(
          'p',
          'note',
          state.bag.length
            ? 'Pick something to look at it. A double click puts it on.'
            : 'The bag is empty. Foes and chests will see to that.',
        );
      return el(
        'article',
        'detail',
        el('div', 'grow', ...itemCard(game, item)),
        el(
          'div',
          'buttons',
          button(
            'go',
            () => {
              game.wear(item);
              picked = null;
              refresh();
            },
            'Wear',
          ),
          button(
            '',
            () => {
              item.locked = !item.locked;
              refresh();
            },
            item.locked ? 'Let go' : 'Keep',
          ),
          item.locked
            ? null
            : tip(
                button(
                  '',
                  () => {
                    game.meltDown([item]);
                    picked = null;
                    refresh();
                  },
                  'Melt',
                ),
                () => [
                  `Gives ${RARITY_BARS[item.rarity]} ${materialName(`bar-${Math.min(5, Math.ceil(item.level / 3))}`).toLowerCase()}${RARITY_BARS[item.rarity] > 1 ? 's' : ''}`,
                ],
              ),
        ),
      );
    },
    'part',
  );
  const best = live.enable(
    button(
      '',
      () => {
        for (const s of SLOTS) {
          const top = state.bag.filter((i) => KIND[i.kind].slot === s && better(i)).sort((a, b) => itemWorth(b) - itemWorth(a))[0];
          if (top) game.wear(top);
        }
        picked = null;
        refresh();
      },
      'Wear the best',
    ),
    () => state.bag.some(better),
  );
  const spare = (): Item[] => state.bag.filter((i) => !i.locked && !i.unique && !better(i));
  const melt = tip(
    live.enable(
      button(
        '',
        () => {
          game.meltDown(spare());
          picked = null;
          refresh();
        },
        'Melt the rest',
      ),
      () => spare().length > 0,
    ),
    () => ['Turns everything that is no better than what you wear into bars. Kept and storied pieces stay.'],
  );
  return [
    el('div', 'gear', worn, figures),
    stance,
    heading(
      'Bag',
      live.text(() => `${state.bag.length} / ${BAG_SIZE}`, 'faint'),
      best,
      melt,
    ),
    bag,
    detail,
  ];
}

function fittingsPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  return [
    note('Work done on what you carry. It stays when you change your gear, so it is never wasted.'),
    ...FITTING_IDS.map((id) => {
      const f = FITTINGS[id];
      const level = (): number => game.state.fittings[id];
      return live.part(level, (inner) => {
        const order = nextFitting(game, id);
        const tier = Math.min(5, Math.floor(level() / FITTING_STEP) + 1);
        const buy = button('buy', () => {
          if (buyFitting(game, id)) ui.click();
          live.update();
        });
        if (order) {
          const gold = el('span', 'cost', icon('coin', 1), short(order.gold));
          const bars = el('span', 'cost', icon(sprite(order.material), 1), String(order.count));
          inner.toggle(gold, 'short', () => game.state.gold < order.gold);
          inner.toggle(bars, 'short', () => !has(game, order.material, order.count));
          buy.append(gold, bars);
          tip(buy, () => [
            `${short(order.gold)} gold and ${order.count} ${materialName(order.material).toLowerCase()}s. You have ${game.state.bank[order.material] ?? 0}.`,
          ]);
          inner.enable(buy, () => game.state.gold >= order.gold && has(game, order.material, order.count));
        } else {
          buy.textContent = 'Finished';
          buy.disabled = true;
        }
        const pips = el('span', 'pips');
        for (let i = 0; i < FITTING_MAX / FITTING_STEP; i++) pips.append(el('i', `m${i + 1}`, el('i', '')));
        [...pips.children].forEach(
          (p, i) =>
            ((p.firstChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, (level() - i * FITTING_STEP) / FITTING_STEP)) * 100}%`),
        );
        return el(
          'article',
          'row',
          el('div', 'plate', icon(sprite(f.icon(tier)))),
          el(
            'div',
            'grow',
            el('b', '', f.name, el('span', 'faint', `  ${level()}`)),
            el('small', '', `+${percent(f.per * level())} ${f.text}`),
            pips,
          ),
          buy,
        );
      });
    }),
  ];
}

function abilitiesPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  return [
    note('Left alone, the hero uses these when ready. Use one yourself and it hits half as hard again.'),
    ...ABILITY_IDS.map((id) =>
      live.part(
        () => (game.derived.abilities.includes(id) ? 1 : 0),
        () => {
          const a = ABILITIES[id];
          if (!game.derived.abilities.includes(id))
            return el(
              'article',
              'row closed',
              el('div', 'plate', icon('question')),
              el(
                'div',
                'grow',
                el('b', '', id === 'spin' ? a.name : 'Something in a chest'),
                el('small', '', id === 'spin' ? 'Swordplay level 5' : 'Deep in a dungeon you have not finished'),
              ),
            );
          const box = Object.assign(el('input'), { type: 'checkbox', checked: game.state.auto[id] });
          box.addEventListener('change', () => (game.state.auto[id] = box.checked));
          return el(
            'article',
            'row',
            el('div', 'plate', icon(abilitySprite(id))),
            el('div', 'grow', el('b', '', a.name), el('small', '', a.text), a.opens ? el('small', 'good', a.opens) : null),
            id === 'shield' ? el('small', 'faint', 'By hand') : el('label', 'check', box, 'By itself'),
          );
        },
      ),
    ),
    heading('Melting'),
    (() => {
      const pick = el('select');
      ['Keep everything', ...RARITIES.slice(0, 3).map((r) => `Melt ${r.toLowerCase()}${r === 'Plain' ? '' : ' and lesser'} finds`)].forEach(
        (text, i) => pick.append(Object.assign(el('option', '', text), { value: String(i) })),
      );
      pick.value = String(game.state.options.salvage);
      pick.addEventListener('change', () => (game.state.options.salvage = Number(pick.value)));
      return el('label', 'field', 'New gear that is no upgrade', pick);
    })(),
  ];
}

export const heroPanel: PanelBuilder = (ui, live) =>
  pages(ui, live, 'hero', { Gear: (l) => gearPage(ui, l), Fittings: (l) => fittingsPage(ui, l), Abilities: (l) => abilitiesPage(ui, l) });

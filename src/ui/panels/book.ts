import { button, el, type Live } from '../../core/dom.ts';
import { percent, short, span } from '../../core/format.ts';
import { ABILITIES } from '../../game/content/abilities.ts';
import { PERKS, STATS, UNIQUES } from '../../game/content/items.ts';
import { PETS } from '../../game/content/pets.ts';
import { CURIO_STARS, FIELDS } from '../../game/content/world.ts';
import { curioStars } from '../../game/derive.ts';
import { curioSprite, itemSprite, sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { region } from '../words.ts';
import { heading, note, pages, stars } from './parts.ts';

const PIECE = {
  piece: ['piece', 'A piece of heart'],
  bottle: ['bottle', 'A bottled fairy'],
  cache: ['satchel', 'Somebody’s best things'],
} as const;

function curios(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    note('Every creature carries something it cannot explain. More of the same earn stars, and every star counts.'),
    live.part(
      () => state.curios.join(),
      () =>
        FIELDS.map(({ monster }, i) => {
          const count = state.curios[i] as number;
          const have = curioStars(count);
          const face = icon(curioSprite(monster.id));
          if (!count) face.classList.add('unknown');
          const next = CURIO_STARS[have];
          return tip(el('div', `entry${count ? '' : ' closed'}`, face, stars(have)), () => [
            el('b', '', count ? monster.curio.name : 'Not found yet'),
            el('small', 'quote', count ? monster.curio.text : `Carried by ${monster.name}s`),
            el(
              'span',
              'good',
              `+${percent(monster.curio.per * Math.max(1, have), 1)} ${STATS[monster.curio.stat].text}${have ? '' : ' with the first star'}`,
            ),
            next ? `${count} found, next star at ${next}` : `${count} found`,
          ]);
        }),
      'entries',
    ),
  ];
}

function storied(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    note('Ten things people still talk about. Each does something nothing else can.'),
    live.part(
      () => state.uniques.join(),
      () =>
        Object.entries(UNIQUES).map(([id, u]) => {
          const known = state.uniques.includes(id);
          const face = icon(itemSprite({ kind: u.kind, level: u.region * 3 + 4 }));
          if (!known) face.classList.add('unknown');
          const from = u.boss ? region(u.region).dungeon.boss.name : `something in ${region(u.region).name}`;
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', face),
            el(
              'div',
              'grow',
              el('b', known ? 'r4' : '', known ? u.name : 'Only a rumour'),
              el('small', '', known ? PERKS[u.perk] : `They say ${from} has it`),
            ),
          );
        }),
      'stack',
    ),
  ];
}

function friends(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    note('Companions choose you, not the other way round. Each brings a little luck.'),
    live.part(
      () => `${state.pets.join()}/${state.pet}`,
      () =>
        Object.entries(PETS).map(([id, pet]) => {
          const known = state.pets.includes(id);
          const face = icon(sprite(id));
          if (!known) face.classList.add('unknown');
          const walk = button(
            state.pet === id ? 'go on' : 'go',
            () => {
              state.pet = state.pet === id ? null : id;
              ui.click();
              live.update();
            },
            state.pet === id ? 'Stay home' : 'Come along',
          );
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', face),
            el(
              'div',
              'grow',
              el('b', known ? 'r3' : '', known ? pet.name : 'Someone shy'),
              el('small', '', known ? pet.text : `Seen near: ${pet.from}`),
            ),
            known ? walk : null,
          );
        }),
      'stack',
    ),
  ];
}

function secrets(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    note('Things in the scenery that were not put there by nature. Look at the picture, not the list.'),
    live.part(
      () => `${state.secrets.join()}/${state.treasures.length}/${FIELDS.filter((_, i) => ui.game.fieldOpen(i)).length}`,
      () =>
        FIELDS.map(({ name, secret }, i) => {
          if (!ui.game.fieldOpen(i)) return null;
          const open = state.secrets.includes(i);
          const [face, gave] = PIECE[secret.gives];
          const can = state.treasures.includes(secret.tool);
          return el(
            'article',
            `row${open ? '' : ' closed'}`,
            el('div', 'plate', icon(open ? face : 'question')),
            el(
              'div',
              'grow',
              el('b', '', name),
              el('small', '', open ? gave : secret.text),
              !open && can ? el('small', 'good', `${ABILITIES[secret.tool].opens}`) : null,
            ),
          );
        }).filter((x) => x !== null),
      'stack',
    ),
  ];
}

function tally(ui: Ui, live: Live): HTMLElement[] {
  const { state, derived } = ui.game;
  const line = (label: string, read: () => string): HTMLElement => el('div', 'stat', el('span', '', label), live.text(read));
  const { counts } = state;
  return [
    heading('So far'),
    el(
      'div',
      'stats single',
      line('Time in Dawdlemere', () => span(state.time)),
      line('Total level', () => String(ui.game.derived.totalLevel)),
      line('Foes seen off', () => short(counts.kills)),
      line('Guardians beaten', () => short(state.bosses.reduce((a, b) => a + b, 0))),
      line('Weak points struck', () => short(counts.weak)),
      line('Blows blocked', () => short(counts.blocks)),
      line('Bounties paid', () => short(counts.bounties)),
      line('Wisps caught', () => short(counts.wisps)),
      line('Logs, ore and fish', () => short(counts.gathered)),
      line('Gear forged', () => short(counts.crafted)),
      line('Meals cooked', () => short(counts.cooked)),
      line('Times fallen over', () => short(counts.deaths)),
      line('Festivals', () => short(counts.festivals)),
    ),
    derived ? note('Nobody is counting. Except this page.') : note(''),
  ];
}

export const bookPanel: PanelBuilder = (ui, live) =>
  pages(ui, live, 'book', {
    Curios: (l) => curios(ui, l),
    Storied: (l) => storied(ui, l),
    Friends: (l) => friends(ui, l),
    Secrets: (l) => secrets(ui, l),
    Tally: (l) => tally(ui, l),
  });

import { button, el } from '../core/dom.ts';
import type { Report } from '../game/catchup.ts';
import { UNIQUES } from '../game/content/items.ts';
import { materialName } from '../game/content/materials.ts';
import { PETS } from '../game/content/pets.ts';
import { SKILLS, type SkillId } from '../game/content/skills.ts';
import { sprite } from '../scene/look.ts';
import { icon } from './icon.ts';
import { field, region, short, span } from './words.ts';

const NOTABLE: Record<string, (id: string) => string> = {
  unique: (id) => `Found ${UNIQUES[id]?.name}`,
  curio: (id) => `${field(Number(id)).monster.curio.name} gained a star`,
  pet: (id) => `${PETS[id]?.name} came along`,
  key: (id) => `Found the ${region(Number(id)).dungeon.key}`,
  field: (id) => `The way to ${field(Number(id)).name} opened`,
  region: (id) => `The ${region(Number(id)).dungeon.boss.bell} rings again`,
};

/** What the hero got up to while the game was closed. */
export function reportCard(report: Report): HTMLDialogElement {
  const levels = Object.entries(report.levels).map(([id, [from, to]]) =>
    el(
      'div',
      'stat',
      el('span', '', icon(sprite(SKILLS[id as SkillId].icon), 1), ` ${SKILLS[id as SkillId].name}`),
      el('span', 'good', `${from} to ${to}`),
    ),
  );
  const goods = Object.entries(report.materials)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => el('span', 'cost', icon(sprite(id), 1), `${materialName(id)} x${short(n)}`));
  const news = [...new Set(report.notable)].slice(0, 8).map((n) => {
    const at = n.indexOf(':');
    return el('p', 'r4', (NOTABLE[n.slice(0, at)] as (id: string) => string)(n.slice(at + 1)));
  });
  const dialog = el(
    'dialog',
    'report',
    el('h1', '', 'While you were away'),
    el('p', 'note', `${span(report.seconds)} went by.`),
    el(
      'div',
      'stats single',
      el('div', 'stat', el('span', '', 'Gold'), el('span', 'gold-count', `+${short(report.gold)}`)),
      report.kills ? el('div', 'stat', el('span', '', 'Foes seen off'), el('span', '', short(report.kills))) : null,
      report.items ? el('div', 'stat', el('span', '', 'Pieces of gear'), el('span', '', short(report.items))) : null,
      report.deaths ? el('div', 'stat', el('span', '', 'Times fallen over'), el('span', 'bad', short(report.deaths))) : null,
      ...levels,
    ),
    goods.length ? el('div', 'goods', ...goods) : null,
    ...news,
    button('gold wide', () => dialog.close(), 'Good to be back'),
  );
  dialog.addEventListener('close', () => dialog.remove());
  return dialog;
}

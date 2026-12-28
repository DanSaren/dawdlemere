import { button, el, type Live } from '../../core/dom.ts';
import { percent, short } from '../../core/format.ts';
import { KIND, KINDS, type Kind, RARITIES } from '../../game/content/items.ts';
import { FORGE, JOBS, type JobId, MEAL_HEALS, METAL_NAMES, materialId, materialName, TIER_LEVEL } from '../../game/content/materials.ts';
import { LEVEL_XP, MAX_LEVEL, SKILL_IDS, SKILLS, type SkillId } from '../../game/content/skills.ts';
import type { Task } from '../../game/state.ts';
import { forgeOdds } from '../../game/systems/loot.ts';
import { burnChance, workTime } from '../../game/systems/work.ts';
import { sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { region } from '../words.ts';
import { heading, note } from './parts.ts';

let skill: SkillId = 'wood';
let metal = 0;
const JOB_OF: Partial<Record<SkillId, JobId>> = { wood: 'wood', mine: 'mine', fish: 'fish', smith: 'smelt', cook: 'cook' };
const same = (a: Task, b: Task): boolean => JSON.stringify(a) === JSON.stringify(b);

function start(ui: Ui, live: Live, task: Task): HTMLButtonElement {
  const { game } = ui;
  const b = button('go', () => {
    ui.click();
    if (!game.setTask(task)) ui.say(game.refusal(task) ?? '');
  });
  live.watch(
    () => (same(game.state.task, task) ? 'Busy' : 'Start'),
    (text) => (b.textContent = text),
  );
  live.toggle(b, 'on', () => same(game.state.task, task));
  return live.enable(b, () => same(game.state.task, task) || game.refusal(task) === null);
}

function jobRow(ui: Ui, live: Live, job: JobId, tier: number): HTMLElement {
  const { game } = ui;
  const info = JOBS[job];
  const made = materialId(info.makes, tier);
  const level = TIER_LEVEL[tier] as number;
  const task: Task = { kind: 'job', job, tier };
  if (game.derived.levels[info.skill] < level || !game.regionOpen(tier)) {
    const why = [
      game.derived.levels[info.skill] < level ? `${SKILLS[info.skill].name} ${level}` : '',
      game.regionOpen(tier) ? '' : `the road to ${region(tier).name}`,
    ]
      .filter(Boolean)
      .join(' and ');
    const face = icon(sprite(made));
    face.classList.add('unknown');
    return el(
      'article',
      'row closed',
      el('div', 'plate', face),
      el('div', 'grow', el('b', '', materialName(made)), el('small', '', `Needs ${why}`)),
    );
  }
  const about = live.text(() => {
    const time = `${workTime(game, task).toFixed(1)}s, ${info.xp[tier]} xp`;
    if (job !== 'cook') return time;
    const burn = burnChance(game.derived.levels.cook, tier);
    return `Heals ${((MEAL_HEALS[tier] as number) * game.derived.heal) / 10} hearts, ${time}${burn ? `, burns ${percent(burn)}` : ''}`;
  });
  const needs = info.needs?.map((n) => {
    const id = materialId(n.kind, tier);
    const cost = tip(el('span', 'cost', icon(sprite(id), 1), String(n.count)), () => [
      `${n.count} ${materialName(id)}. You have ${short(game.state.bank[id] ?? 0)}.`,
    ]);
    live.toggle(cost, 'short', () => (game.state.bank[id] ?? 0) < n.count);
    return cost;
  });
  const row = el(
    'article',
    'row',
    el(
      'div',
      'plate',
      icon(sprite(made)),
      live.text(() => short(game.state.bank[made] ?? 0), 'count'),
    ),
    el('div', 'grow', el('b', '', materialName(made), ...(needs ?? [])), el('small', '', about)),
    start(ui, live, task),
  );
  live.toggle(row, 'here', () => same(game.state.task, task));
  return row;
}

function forge(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const pick = el('div', 'strip small');
  METAL_NAMES.forEach((name, i) => {
    const b = live.enable(
      button(
        '',
        () => {
          metal = i;
          ui.click();
          live.update();
        },
        name,
      ),
      () => game.derived.levels.smith >= (TIER_LEVEL[i] as number) && game.regionOpen(i),
    );
    live.toggle(b, 'on', () => metal === i);
    pick.append(b);
  });
  const grid = live.part(
    () => `${metal}/${game.derived.levels.smith}`,
    (inner) =>
      KINDS.map((kind: Kind) => {
        const task: Task = { kind: 'forge', item: kind, tier: metal };
        const b = tip(
          button(
            'slot',
            () => {
              ui.click();
              if (!game.setTask(task)) ui.say(game.refusal(task) ?? '');
            },
            icon(sprite(`${kind}-${metal + 1}`)),
          ),
          () => {
            const odds = forgeOdds(game.derived.levels.smith - (TIER_LEVEL[metal] as number));
            const total = odds.reduce((a, c) => a + c, 0);
            return [
              el('b', '', `${METAL_NAMES[metal]} ${KIND[kind].name}`),
              el('small', '', `${FORGE.bars} bars, ${workTime(game, task).toFixed(1)}s, ${FORGE.xp[metal]} xp`),
              ...odds.map((o, i) => el('span', `r${i}`, `${RARITIES[i]} ${percent(o / total)}`)),
            ];
          },
        );
        inner.toggle(b, 'on', () => same(game.state.task, task));
        inner.toggle(b, 'dim', () => game.refusal(task) !== null);
        return b;
      }),
    'forge',
  );
  return [
    heading(
      'Forge',
      live.text(() => `${FORGE.bars} bars each, you have ${short(game.state.bank[materialId('bar', metal)] ?? 0)}`, 'faint'),
    ),
    pick,
    grid,
  ];
}

export const workPanel: PanelBuilder = (ui, live) => {
  const { game } = ui;
  const { state } = game;
  const table = el('div', 'skills');
  for (const id of SKILL_IDS) {
    const level = (): number => game.derived.levels[id];
    const share = (): number => {
      const [from, to] = [LEVEL_XP[level()] as number, LEVEL_XP[level() + 1] ?? 1];
      return level() >= MAX_LEVEL ? 1 : (state.xp[id] - from) / (to - from);
    };
    const b = button(
      'skill',
      () => {
        ui.click();
        skill = id;
        live.update();
      },
      icon(sprite(SKILLS[id].icon)),
      live.text(level, 'level'),
      live.bar('thin', share),
    );
    b.setAttribute('aria-label', SKILLS[id].name);
    tip(b, () => [
      el('b', '', `${SKILLS[id].name} ${level()}`),
      el('small', '', SKILLS[id].gives),
      `${short(state.xp[id])} xp`,
      level() < MAX_LEVEL ? `${short((LEVEL_XP[level() + 1] as number) - state.xp[id])} to level ${level() + 1}` : 'As far as it goes',
    ]);
    live.toggle(b, 'on', () => skill === id);
    table.append(b);
  }
  const total = live.text(() => `Total level ${game.derived.totalLevel}`, 'faint');
  const list = live.part(
    () => `${skill}/${TIER_LEVEL.filter((l) => game.derived.levels[skill] >= l).length}/${state.bosses.filter(Boolean).length}`,
    (inner) => {
      const job = JOB_OF[skill];
      if (!job) {
        const how = {
          sword: 'Fight with a bold or even stance to train it.',
          guard: 'Fight with a wary or even stance to train it.',
          vigor: 'Every fight trains it a little.',
        }[skill as 'sword' | 'guard' | 'vigor'];
        return [
          heading(SKILLS[skill].name),
          note(`${SKILLS[skill].gives}. ${how}`),
          button('go wide', () => ui.open('hero'), 'Choose a stance'),
        ];
      }
      const rows = TIER_LEVEL.map((_, tier) => jobRow(ui, inner, job, tier));
      return [heading(job === 'smelt' ? 'Smelt' : SKILLS[skill].name), ...rows, ...(job === 'smelt' ? forge(ui, inner) : [])];
    },
    'stack',
  );
  return [heading('Skills', total), table, list];
};

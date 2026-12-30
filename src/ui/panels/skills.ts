import { button, el, type Live } from '../../core/dom.ts';
import { percent, short, span } from '../../core/format.ts';
import { ABILITY_IDS, ART_LEVEL, isTreasure } from '../../game/content/abilities.ts';
import { ENCHANT_IDS, ENCHANTS } from '../../game/content/enchants.ts';
import { KIND, KINDS, type Kind, RARITIES } from '../../game/content/items.ts';
import {
  JOBS,
  type JobId,
  jobXp,
  MEAL_HEALS,
  METAL_NAMES,
  materialId,
  materialName,
  TOOL_IDS,
  TOOLS,
} from '../../game/content/materials.ts';
import { POTIONS, type Potion, potionPower } from '../../game/content/potions.ts';
import { LEVEL_XP, MAX_LEVEL, SKILL_IDS, SKILLS, type SkillId } from '../../game/content/skills.ts';
import { CASTS, EFFECTS, SPELLS } from '../../game/content/spells.ts';
import { levelOf, regionOfTier, TIERS } from '../../game/content/tiers.ts';
import { growTime, PATCHES, seedPrice } from '../../game/content/village.ts';
import { isMage } from '../../game/derive.ts';
import type { Stance, Task } from '../../game/state.ts';
import { bountyGold, swapBounty, swapPrice } from '../../game/systems/combat.ts';
import { clearPatch, harvest, plant, plantRefusal } from '../../game/systems/farm.ts';
import { interest, stock } from '../../game/systems/growth.ts';
import { forgeOdds } from '../../game/systems/loot.ts';
import { potionTime, toggleDrink } from '../../game/systems/magic.ts';
import { burnChance, buyTool, forgeXp, isBlunt, nextTool, recipe, workTime } from '../../game/systems/work.ts';
import { spellSprite, sprite, toolSprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { type Milestone, milestones } from '../milestones.ts';
import { tip } from '../tooltip.ts';
import { field, region } from '../words.ts';
import { counter, dark, fact, heading, lessonWords, note, paper, pip, price, sameTask, send, tile } from './parts.ts';

let skill: SkillId = 'wood';
export function showSkill(id: string): void {
  if ((SKILL_IDS as readonly string[]).includes(id)) skill = id as SkillId;
}
const JOB_OF: Partial<Record<SkillId, JobId>> = {
  wood: 'wood',
  mine: 'mine',
  fish: 'fish',
  magic: 'rune',
  smith: 'smelt',
  cook: 'cook',
  brew: 'brew',
};
/** What was last looked at in each job, and at the forge. */
const looked = new Map<JobId, number>();
let metal = -1;
let kind: Kind = 'sword';
let seed = -1;

/** How far a level is along. */
export const levelShare = (xp: number, level: number): number => {
  const [from, to] = [LEVEL_XP[level] as number, LEVEL_XP[level + 1] ?? 1];
  return level >= MAX_LEVEL ? 1 : (xp - from) / (to - from);
};

/** Ten tiers of one kind of work, and under them the one that is chosen. */
function jobTiles(ui: Ui, live: Live, job: JobId): HTMLElement[] {
  const { game } = ui;
  const info = JOBS[job];
  const taskOf = (tier: number): Task => ({ kind: 'job', job, tier });
  const able = (tier: number): boolean => game.derived.levels[info.skill] >= levelOf(tier) && game.regionOpen(regionOfTier(tier));
  if (!looked.has(job)) {
    let best = 0;
    for (let t = 0; t < TIERS; t++) if (able(t)) best = t;
    const { task } = game.state;
    looked.set(job, task.kind === 'job' && task.job === job ? task.tier : best);
  }
  const at = (): number => looked.get(job) ?? 0;
  const grid = el('div', 'tiles five');
  for (let tier = 0; tier < TIERS; tier++) {
    const id = materialId(info.makes, tier);
    const t = tile(
      sprite(id),
      materialName(id),
      () => {
        looked.set(job, tier);
        if (able(tier)) send(ui, taskOf(tier));
        else ui.click();
        live.update();
      },
      counter(live, () => stock(game, id)),
      pip(live, () => (able(tier) ? interest(game, info.skill, tier) : 0)),
    );
    t.append(live.show(el('span', 'needs', String(levelOf(tier))), () => !able(tier)));
    live.toggle(t, 'locked', () => !able(tier));
    live.toggle(t, 'on', () => sameTask(game.state.task, taskOf(tier)));
    live.toggle(t, 'looked', () => at() === tier);
    grid.append(tip(t, () => [el('b', '', materialName(id)), able(tier) ? 'Press to begin' : `Needs level ${levelOf(tier)}`]));
  }
  const about = live.part(at, (inner) => {
    const tier = at();
    const id = materialId(info.makes, tier);
    const task = taskOf(tier);
    const facts = [
      fact(
        'star',
        inner.text(() => `${jobXp(job, tier)} experience every ${workTime(game, task).toFixed(1)}s  `),
        inner.part(
          () => interest(game, info.skill, tier).toFixed(2),
          () => lessonWords(interest(game, info.skill, tier)),
          'inline',
        ),
      ),
    ];
    if (job === 'cook')
      facts.push(
        fact(
          'skill-vigor',
          inner.text(() => {
            const burn = burnChance(game, tier);
            return `Heals ${(((MEAL_HEALS[tier] as number) * game.derived.heal) / 10).toFixed(1)} hearts${burn ? `, burns ${percent(burn)}` : ''}`;
          }),
        ),
      );
    if (job === 'brew')
      facts.push(
        fact(
          'skill-brew',
          inner.text(
            () =>
              `+${percent(potionPower(tier, game.derived.levels.brew, game.derived.talents.has('strong')))} ${(POTIONS[tier] as Potion).text} for ${Math.round(potionTime(game) / 60)} minutes`,
          ),
        ),
      );
    facts.push(
      inner.show(fact('tools', 'Your tool is too soft for this and works slowly. Make a better one under Smithing.'), () =>
        isBlunt(game, job, tier),
      ),
    );
    const why = inner.text(() => game.refusal(task) ?? '', 'bad');
    const start = button('gold', () => {
      send(ui, task);
      live.update();
    });
    inner.watch(
      () => (sameTask(game.state.task, task) ? 'At it' : 'Begin'),
      (text) => (start.textContent = text),
    );
    inner.enable(start, () => !sameTask(game.state.task, task) && game.refusal(task) === null);
    return paper(
      'offer',
      el('div', 'plate', icon(sprite(id))),
      el(
        'div',
        'grow',
        el('b', 'title', materialName(id)),
        ...facts,
        info.needs ? price(ui, inner, { gold: 0, goods: info.needs.map((n) => ({ id: materialId(n.kind, tier), count: n.count })) }) : null,
        inner.show(why, () => game.refusal(task) !== null),
      ),
      start,
    );
  });
  return [grid, about];
}

function forge(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const able = (tier: number): boolean => game.derived.levels.smith >= levelOf(tier) && game.regionOpen(regionOfTier(tier));
  if (metal < 0) for (let t = 0; t < TIERS; t++) if (able(t)) metal = t;
  const metals = el('div', 'metals');
  METAL_NAMES.forEach((name, i) => {
    const b = tip(
      tile(sprite(materialId('bar', i)), name, () => {
        metal = i;
        ui.click();
        live.update();
      }),
      () => [name, el('small', '', able(i) ? '' : `Needs Smithing ${levelOf(i)}`)],
    );
    live.toggle(b, 'on', () => metal === i);
    live.toggle(b, 'locked', () => !able(i));
    metals.append(b);
  });
  const grid = live.part(
    () => metal,
    (inner) =>
      KINDS.map((k) => {
        const task: Task = { kind: 'forge', item: k, tier: metal };
        const b = tip(
          tile(sprite(`${k}-${metal + 1}`), KIND[k].name, () => {
            kind = k;
            ui.click();
            live.update();
          }),
          () => [`${METAL_NAMES[metal]} ${KIND[k].name}`],
        );
        inner.toggle(b, 'looked', () => kind === k);
        inner.toggle(b, 'on', () => sameTask(game.state.task, task));
        inner.toggle(b, 'dim', () => game.refusal(task) !== null);
        return b;
      }),
    'tiles nine',
  );
  const about = live.part(
    () => `${metal}/${kind}/${game.derived.levels.smith}`,
    (inner) => {
      const task: Task = { kind: 'forge', item: kind, tier: metal };
      const info = KIND[kind];
      const odds = forgeOdds(game.derived.levels.smith - levelOf(metal), game.derived.talents);
      const total = odds.reduce((a, c) => a + c, 0);
      const start = button('gold', () => {
        send(ui, task);
        live.update();
      });
      inner.watch(
        () => (sameTask(game.state.task, task) ? 'At it' : 'Forge'),
        (text) => (start.textContent = text),
      );
      inner.enable(start, () => !sameTask(game.state.task, task) && game.refusal(task) === null);
      return paper(
        'offer',
        el('div', 'plate', icon(sprite(`${kind}-${metal + 1}`))),
        el(
          'div',
          'grow',
          el('b', 'title', `${METAL_NAMES[metal]} ${info.name}`),
          info.trait ? el('small', '', info.trait) : null,
          info.needs && metal ? el('small', '', `Worn from ${SKILLS[info.needs].name} ${levelOf(metal)}`) : null,
          price(ui, inner, { gold: 0, goods: recipe(kind, metal) }),
          el('div', 'odds', ...odds.map((o, i) => el('span', `r${i}`, `${RARITIES[i]} ${percent(o / total)}`))),
          fact(
            'star',
            inner.text(() => `${short(forgeXp(kind, metal))} experience in ${workTime(game, task).toFixed(0)}s  `),
            lessonWords(interest(game, 'smith', metal)),
          ),
        ),
        start,
      );
    },
  );
  const tools = TOOL_IDS.map((id) =>
    live.part(
      () => `${game.state.tools[id]}/${game.derived.levels.smith >= (nextTool(game, id)?.level ?? 0)}`,
      (inner) => {
        const tier = game.state.tools[id];
        const order = nextTool(game, id);
        const make = button(
          '',
          () => {
            if (buyTool(game, id)) ui.click();
            live.update();
          },
          'Make',
        );
        inner.enable(
          make,
          () =>
            order !== null &&
            game.derived.levels.smith >= order.level &&
            order.goods.every((x) => stock(game, x.id) >= x.count) &&
            game.state.gold >= order.gold,
        );
        return el(
          'article',
          'row',
          el('div', 'plate', icon(toolSprite(id, tier))),
          el(
            'div',
            'grow',
            el('b', '', `${METAL_NAMES[tier]} ${TOOLS[id].name}`),
            order
              ? game.derived.levels.smith >= order.level
                ? price(ui, inner, order)
                : el('small', '', `${METAL_NAMES[order.tier]} needs Smithing ${order.level}`)
              : el('small', '', 'As good as they come'),
          ),
          order ? make : null,
        );
      },
    ),
  );
  return [
    heading('Forge'),
    metals,
    grid,
    about,
    heading('Tools'),
    note('One of each is all anyone needs, as long as it is as hard as what it hits.'),
    ...tools,
  ];
}

function farmPage(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  if (seed < 0) for (let t = 0; t < TIERS; t++) if (!plantRefusal(game, t)) seed = t;
  const seeds = el('div', 'tiles ten');
  for (let tier = 0; tier < TIERS; tier++) {
    const id = materialId('crop', tier);
    const able = (): boolean => plantRefusal(game, tier) === null;
    const t = tile(
      sprite(id),
      materialName(id),
      () => {
        seed = tier;
        ui.click();
        live.update();
      },
      counter(live, () => stock(game, id)),
      pip(live, () => (able() ? interest(game, 'farm', tier) : 0)),
    );
    live.toggle(t, 'locked', () => !able());
    live.toggle(t, 'on', () => seed === tier);
    seeds.append(
      tip(t, () => [
        el('b', '', materialName(id)),
        `Ripe after ${span(growTime(tier) / game.derived.growth)}. Seeds cost ${short(seedPrice(tier))} gold.`,
        able() ? lessonWords(interest(game, 'farm', tier)) : el('span', 'bad', plantRefusal(game, tier) ?? ''),
      ]),
    );
  }
  const sow = (at: number): void => {
    if (plant(game, at, seed)) ui.click();
    else ui.say(plantRefusal(game, seed) ?? `The seeds cost ${short(seedPrice(seed))} gold.`);
  };
  const beds = el('div', 'beds');
  for (let i = 0; i < PATCHES; i++) {
    const b = button('bed', () => {
      const patch = state.patches[i];
      if (i >= game.derived.patches) return ui.say('Every five levels of the vegetable plot dig another patch.');
      if (patch && patch.crop >= 0 && patch.grown >= 1) harvest(game, i, true);
      else if (patch && patch.crop === seed) return;
      else sow(i);
      live.update();
    });
    b.append(
      live.part(
        () => `${i < game.derived.patches}/${state.patches[i]?.crop}/${(state.patches[i]?.grown ?? 0) >= 1}/${state.patches[i]?.giant}`,
        () => {
          const patch = state.patches[i];
          if (i >= game.derived.patches) return icon('lock');
          if (!patch || patch.crop < 0) return el('small', '', 'Bare');
          const face = icon(sprite(patch.grown >= 1 ? `crop-${patch.crop + 1}` : 'grow-2'), patch.giant && patch.grown >= 1 ? 4 : 2);
          return patch.grown >= 1 ? face : [face, icon(sprite(`crop-${patch.crop + 1}`), 1)];
        },
        'part',
      ),
      live.show(
        live.bar('thin', () => state.patches[i]?.grown ?? 0),
        () => (state.patches[i]?.crop ?? -1) >= 0 && i < game.derived.patches,
      ),
    );
    live.toggle(b, 'ripe', () => (state.patches[i]?.grown ?? 0) >= 1 && (state.patches[i]?.crop ?? -1) >= 0);
    live.toggle(b, 'locked', () => i >= game.derived.patches);
    beds.append(
      tip(b, () => {
        const patch = state.patches[i];
        if (i >= game.derived.patches) return ['Every five levels of the vegetable plot dig another patch'];
        if (!patch || patch.crop < 0) return [`Press to plant ${materialName(materialId('crop', seed)).toLowerCase()}`];
        const name = materialName(materialId('crop', patch.crop));
        return patch.grown >= 1
          ? [`${name}, ripe. Press to pick`, el('small', '', 'Picked by hand, there is more of it')]
          : [`${name}, ripe in ${span(((1 - patch.grown) * growTime(patch.crop)) / game.derived.growth)}`];
      }),
    );
  }
  const ripe = (): number[] =>
    state.patches.map((p, i) => (p.crop >= 0 && p.grown >= 1 && i < game.derived.patches ? i : -1)).filter((i) => i >= 0);
  const tendTask: Task = { kind: 'job', job: 'tend', tier: 0 };
  const best = (): Task => {
    const tiers = state.patches.slice(0, game.derived.patches).map((p) => p.crop);
    return { ...tendTask, tier: Math.max(0, ...tiers) };
  };
  const tend = tip(
    button(
      '',
      () => {
        send(ui, best());
        live.update();
      },
      'Tend them',
    ),
    () => ['The hero stays here and helps everything grow. Trains Farming.'],
  );
  live.toggle(tend, 'on', () => state.task.kind === 'job' && state.task.job === 'tend');
  return [
    note('Choose a seed, then press a patch. Crops come back by themselves until you plant something else.'),
    seeds,
    beds,
    el(
      'div',
      'buttons even',
      live.enable(
        button(
          'gold',
          () => {
            for (const i of ripe()) harvest(game, i, true);
            live.update();
          },
          'Pick what is ripe',
        ),
        () => ripe().length > 0,
      ),
      button(
        '',
        () => {
          for (let i = 0; i < game.derived.patches; i++) if (state.patches[i]?.crop !== seed) sow(i);
          live.update();
        },
        'Plant everywhere',
      ),
      tend,
      tip(
        button(
          '',
          () => {
            for (let i = 0; i < PATCHES; i++) clearPatch(game, i);
            live.update();
          },
          'Dig under',
        ),
        () => ['Clears every patch'],
      ),
    ),
    note('Crops feed the houses in the village, fill flasks under Alchemy, and are welcome at festivals.'),
  ];
}

const STANCES: readonly [Stance, string, string, string][] = [
  ['bold', 'Bold', 'skill-sword', '10% more damage. Trains Attack, or Magic with a staff.'],
  ['even', 'Even', 'tools', 'Trains both alike.'],
  ['wary', 'Wary', 'skill-guard', '20% more guard. Trains Defence.'],
];
function fighting(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const row = el('div', 'stances');
  for (const [id, name, face, about] of STANCES) {
    const b = tip(
      button(
        '',
        () => {
          state.stance = id;
          game.changed();
          ui.click();
          live.update();
        },
        icon(sprite(face)),
        name,
      ),
      () => [about],
    );
    live.toggle(b, 'on', () => state.stance === id);
    row.append(b);
  }
  return [
    heading('Stance'),
    row,
    live.part(
      () => state.stance,
      () => note((STANCES.find(([id]) => id === state.stance) as (typeof STANCES)[number])[3]),
    ),
    heading('Abilities'),
    live.part(
      () => state.gear.weapon?.kind ?? '',
      () =>
        note(
          `What you have in hand decides what you can do with it: ${KIND[state.gear.weapon?.kind ?? 'sword'].name.toLowerCase()} now. The hero uses these alone, but yours hit half as hard again.`,
        ),
    ),
    live.part(
      () => `${state.gear.weapon?.kind}/${game.derived.abilities.join()}`,
      () =>
        ABILITY_IDS.filter((id) => !isTreasure(id) || state.treasures.includes(id)).map((id) => {
          const a = game.ability(id);
          const known = game.derived.abilities.includes(id);
          const box = Object.assign(el('input'), { type: 'checkbox', checked: state.auto[id] });
          box.addEventListener('change', () => (state.auto[id] = box.checked));
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', icon(sprite(a.icon))),
            el('div', 'grow', el('b', '', a.name), el('small', '', a.text), a.opens ? el('small', 'good', a.opens) : null),
            known
              ? el('label', 'check', box, 'By itself')
              : el('small', 'bad', `${isMage(state) ? 'Magic' : 'Attack'} ${ART_LEVEL[id as 'quick']}`),
          );
        }),
      'stack',
    ),
  ];
}

function drinking(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const grid = el('div', 'tiles five');
  for (let tier = 0; tier < TIERS; tier++) {
    const id = materialId('potion', tier);
    const b = tip(
      tile(
        sprite(id),
        materialName(id),
        () => {
          toggleDrink(game, tier);
          ui.click();
          live.update();
        },
        counter(live, () => stock(game, id)),
      ),
      () => [
        el('b', '', materialName(id)),
        `+${percent(potionPower(tier, game.derived.levels.brew, game.derived.talents.has('strong')))} ${(POTIONS[tier] as Potion).text}`,
        el('small', '', state.drink.includes(tier) ? 'Press to stop drinking it' : 'Press to keep one open whenever there are any'),
      ],
    );
    live.toggle(b, 'on', () => state.drink.includes(tier));
    live.toggle(b, 'dim', () => stock(game, id) === 0 && !state.drink.includes(tier));
    grid.append(b);
  }
  return [
    heading(
      'Belt',
      live.text(() => `${state.drink.length} of ${game.derived.flasks} chosen`, 'faint'),
    ),
    note('Choose what to drink. The hero opens a new one as soon as the last is empty.'),
    grid,
  ];
}

function hunting(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  return [
    heading('Bounty'),
    live.part(
      () => state.bounty?.field ?? -1,
      (inner) => {
        const b = state.bounty;
        if (!b) return note('Somebody will post one as soon as the second road is open.');
        const f = field(b.field);
        const task: Task = { kind: 'field', field: b.field };
        return paper(
          'offer',
          el('div', 'plate', icon(sprite(f.monster.id))),
          el(
            'div',
            'grow',
            el('b', 'title', `${b.need} ${f.monster.name}s`),
            el('small', '', `${f.name}. Pays ${short(bountyGold(game, b.field, b.need))} gold and a few things.`),
            inner.bar(
              'slim gold',
              () => (state.bounty ? state.bounty.have / state.bounty.need : 0),
              () => `${state.bounty?.have ?? 0} / ${state.bounty?.need ?? 0}`,
            ),
          ),
          el(
            'div',
            'buttons column',
            inner.enable(
              button('gold', () => send(ui, task), 'Hunt'),
              () => !sameTask(state.task, task),
            ),
            tip(
              inner.enable(
                button(
                  '',
                  () => {
                    if (swapBounty(game)) ui.click();
                    live.update();
                  },
                  'Another',
                ),
                () => state.gold >= swapPrice(game),
              ),
              () => [swapPrice(game) ? `Costs ${short(swapPrice(game))} gold` : 'Costs nothing, between friends'],
            ),
          ),
        );
      },
    ),
    heading('Elites'),
    note(
      'One in a great many foes has a name, a temper and a pocket full of better things. They only show themselves out of doors, and not to strangers.',
    ),
    fact(
      'skill-hunt',
      live.text(() => `About one in ${Math.round(160 / game.derived.scent)} right now`),
    ),
    button('wide', () => ui.open('journal', 'Elites'), 'See who has been met'),
  ];
}

/** All the spells a staff can cast, and which of them it should. */
function spellbook(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const staff = (): number => (state.gear.weapon?.kind === 'staff' ? state.gear.weapon.tier : -1);
  const pick = (t: number | null): void => {
    state.spell = t;
    game.changed();
    ui.click();
    live.update();
  };
  return [
    heading('Spells'),
    live.part(staff, () =>
      note(
        staff() < 0
          ? 'With a staff in hand you fight from afar. Spells hit much harder than blades, cost runes, and dislike metal armour.'
          : `Your staff casts the best spell there are runes for, or the one you press. One rune is good for ${CASTS} casts.`,
      ),
    ),
    live.part(
      () => `${staff()}/${state.spell}/${game.derived.spell}`,
      (inner) =>
        SPELLS.map((s, t) => {
          const id = materialId('rune', t);
          const can = t <= staff();
          const tile = tip(
            button(
              'slot tile',
              () => (can ? pick(state.spell === t ? null : t) : ui.say(`${s.name} needs a ${METAL_NAMES[t]} staff or better.`)),
              icon(spellSprite(t)),
            ),
            () => [
              el('b', '', s.name),
              s.text,
              el(
                'small',
                '',
                `${EFFECTS[s.does]}. ${CASTS} casts to a ${materialName(id).toLowerCase()}, you have ${short(stock(game, id))}`,
              ),
              can
                ? el(
                    'span',
                    'good',
                    state.spell === t
                      ? 'Chosen. Press again for the best there is'
                      : game.derived.spell === t
                        ? 'In your staff now'
                        : 'Press to cast this one',
                  )
                : el('span', 'bad', `Needs a ${METAL_NAMES[t]} staff or better, Magic ${levelOf(t)}`),
            ],
          );
          tile.append(can ? inner.text(() => short(stock(game, id)), 'count') : el('span', 'needs', String(levelOf(t))));
          tile.classList.toggle('locked', !can);
          tile.classList.toggle('on', state.spell === t || (state.spell === null && game.derived.spell === t));
          return tile;
        }),
      'tiles five',
    ),
  ];
}

function spells(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  return [
    heading('Enchanting'),
    note('Press a piece of gear in your inventory to weave something into it.'),
    live.part(
      () => ENCHANT_IDS.filter((id) => game.derived.levels.magic >= ENCHANTS[id].level).length,
      () =>
        ENCHANT_IDS.map((id) => {
          const e = ENCHANTS[id];
          const known = game.derived.levels.magic >= e.level;
          const t = el('div', `slot${known ? '' : ' locked'}`, icon(sprite(e.icon)), known ? null : el('span', 'needs', String(e.level)));
          return tip(t, () =>
            [
              el('b', '', e.name),
              `+${percent(e.per, 1)} ${e.text}, for each rank`,
              known ? null : el('span', 'bad', `Needs Magic ${e.level}`),
            ].filter((x) => x !== null),
          );
        }),
      'tiles seven',
    ),
    button('wide', () => ui.open('bag', 'Gear'), 'Open the inventory'),
  ];
}

/** Which milestone of a skill was last pressed. Until then it is the next one. */
const asked = new Map<SkillId, number>();
/** Everything a skill teaches besides new work, as a row of signs, and the one being looked at in words. */
function path(ui: Ui, live: Live, id: SkillId): HTMLElement[] {
  const { game } = ui;
  const steps = milestones(id);
  const level = (): number => game.derived.levels[id];
  const next = (): number => steps.findIndex((m) => m.level > level());
  const at = (): number => asked.get(id) ?? (next() < 0 ? steps.length - 1 : next());
  const row = el('div', 'path');
  steps.forEach((m, i) => {
    const b = tile(
      m.icon,
      `${m.name}, level ${m.level}`,
      () => {
        asked.set(id, i);
        ui.click();
        live.update();
      },
      el('span', 'step', String(m.level)),
    );
    live.toggle(b, 'locked', () => m.level > level());
    live.toggle(b, 'next', () => i === next());
    live.toggle(b, 'looked', () => i === at());
    row.append(tip(b, () => [el('b', '', m.name), m.text]));
  });
  const words = live.part(
    () => `${at()}/${level()}`,
    () => {
      const m = steps[at()] as Milestone;
      const far = m.level - level();
      return [
        el('div', 'grow', el('b', '', m.name), el('small', '', m.text)),
        far > 0 ? el('small', 'far', far === 1 ? 'Next level' : `In ${far} levels`) : el('small', 'far good', 'Learned'),
      ];
    },
    'talent',
  );
  return [
    heading(
      'Along the way',
      live.text(() => `${steps.filter((m) => m.level <= level()).length} of ${steps.length} learned`, 'faint'),
    ),
    row,
    words,
  ];
}

/** The next thing the next levels will open. */
function ahead(ui: Ui, live: Live, id: SkillId): HTMLElement {
  const { game } = ui;
  const level = (): number => game.derived.levels[id];
  return live.part(level, () => {
    const job = id === 'farm' ? 'tend' : JOB_OF[id];
    const tier = job ? Array.from({ length: TIERS }, (_, t) => t).find((t) => levelOf(t) > level()) : undefined;
    const next: HTMLElement[] = [];
    if (job && tier !== undefined) {
      const made = materialId(JOBS[job].makes, tier);
      const open = game.regionOpen(regionOfTier(tier));
      next.push(
        fact(
          sprite(made),
          `Level ${levelOf(tier)}: ${materialName(made)}${open ? '' : `, once you reach ${region(regionOfTier(tier)).name}`}`,
        ),
      );
    }
    if ((id === 'attack' || id === 'defence') && level() < levelOf(TIERS - 1)) {
      const t = Array.from({ length: TIERS }, (_, n) => n).find((n) => levelOf(n) > level()) as number;
      next.push(
        fact(
          sprite(`${id === 'attack' ? 'sword' : 'plate'}-${t + 1}`),
          `Level ${levelOf(t)}: ${METAL_NAMES[t]} ${id === 'attack' ? 'weapons' : 'armour'}`,
        ),
      );
    }
    return next;
  });
}

export const skillsPanel: PanelBuilder = (ui, live) => {
  const { game } = ui;
  const { state } = game;
  const table = el('div', 'skills');
  for (const id of SKILL_IDS) {
    const level = (): number => game.derived.levels[id];
    const b = button(
      'skill',
      () => {
        ui.click();
        skill = id;
        live.update();
      },
      icon(sprite(SKILLS[id].icon)),
      live.text(level, 'level'),
      el('small', '', SKILLS[id].name),
      live.bar('thin', () => levelShare(state.xp[id], level())),
    );
    b.setAttribute('aria-label', SKILLS[id].name);
    tip(b, () => {
      const next = milestones(id).find((m) => m.level > level());
      return [
        el('b', '', `${SKILLS[id].name} ${level()}`),
        el('small', '', SKILLS[id].gives),
        el('small', '', SKILLS[id].how),
        next ? el('span', 'good', `Level ${next.level}: ${next.name}`) : el('span', 'r4', 'Mastered'),
      ];
    });
    live.toggle(b, 'master', () => level() >= MAX_LEVEL);
    live.toggle(b, 'on', () => skill === id);
    table.append(b);
  }
  const list = live.part(
    () => skill,
    (inner) => {
      const id = skill;
      const level = (): number => game.derived.levels[id];
      const head = paper(
        'skill-head',
        dark(icon(sprite(SKILLS[id].icon), 4), false),
        el(
          'div',
          'grow',
          el('h2', '', SKILLS[id].name, ' ', inner.text(level)),
          el('small', '', SKILLS[id].how),
          inner.bar(
            'slim',
            () => levelShare(state.xp[id], level()),
            () =>
              level() >= MAX_LEVEL
                ? 'As far as it goes'
                : `${short((LEVEL_XP[level() + 1] as number) - state.xp[id])} experience to level ${level() + 1}`,
          ),
          ahead(ui, inner, id),
        ),
      );
      const job = JOB_OF[id];
      const body: (HTMLElement | null)[] = [];
      if (id === 'attack' || id === 'defence' || id === 'health') body.push(...fighting(ui, inner));
      else if (id === 'farm') body.push(...farmPage(ui, inner));
      else if (id === 'hunt') body.push(...hunting(ui, inner));
      else if (job) {
        if (id === 'magic') body.push(...spellbook(ui, inner));
        body.push(
          heading(
            { wood: 'Trees', mine: 'Rocks', fish: 'Waters', magic: 'Standing stones', smith: 'Smelting', cook: 'Hearth', brew: 'Cauldron' }[
              id as 'wood'
            ],
          ),
        );
        body.push(...jobTiles(ui, inner, job));
        if (id === 'smith') body.push(...forge(ui, inner));
        if (id === 'brew') body.push(...drinking(ui, inner));
        if (id === 'magic') body.push(...spells(ui, inner));
      }
      return [head, ...path(ui, inner, id), ...body].filter((x) => x !== null);
    },
    'stack',
  );
  return [
    heading(
      'Skills',
      live.text(() => `Total level ${game.derived.totalLevel}`, 'faint'),
    ),
    table,
    list,
  ];
};

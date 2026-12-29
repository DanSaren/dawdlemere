import { button, el, type Live } from '../core/dom.ts';
import { short } from '../core/format.ts';
import { ABILITY_IDS, type Ability, type AbilityId, ART_LEVEL, isTreasure } from '../game/content/abilities.ts';
import { JOBS, MEAL_HEALS, materialId, materialName } from '../game/content/materials.ts';
import { POTIONS } from '../game/content/potions.ts';
import { LEVEL_XP, MAX_LEVEL, SKILLS, type SkillId } from '../game/content/skills.ts';
import { SPARK, spellName } from '../game/content/spells.ts';
import { lessonStep } from '../game/content/tiers.ts';
import { REGIONS } from '../game/content/world.ts';
import { HEART, isMage } from '../game/derive.ts';
import { useAbility } from '../game/systems/combat.ts';
import { foeInterest, interest } from '../game/systems/growth.ts';
import { claimQuest, currentQuest, questReady } from '../game/systems/trade.ts';
import { spellSprite, sprite } from '../scene/look.ts';
import type { Ui } from './context.ts';
import { icon } from './icon.ts';
import { lessonWords } from './panels/parts.ts';
import { levelShare } from './panels/skills.ts';
import { tip } from './tooltip.ts';
import { rewardWords, span, taskWords } from './words.ts';

function hearts(ui: Ui, live: Live): HTMLElement {
  const { game } = ui;
  // Two halves to a heart, as it should be.
  const halves = (): number => Math.ceil((game.state.hp / HEART) * 2 - 0.05);
  const row = live.part(
    () => `${halves()}/${Math.ceil(game.derived.maxHp / HEART)}`,
    () => {
      const now = halves();
      return Array.from({ length: Math.ceil(game.derived.maxHp / HEART) }, (_, i) =>
        icon('heart', 2, Math.max(0, Math.min(2, now - i * 2))),
      );
    },
    'hearts',
  );
  tip(row, () => [`${Math.ceil(game.state.hp)} of ${game.derived.maxHp} health`, el('small', '', 'Meals are eaten at half health')]);
  return row;
}

export function abilityBar(ui: Ui, live: Live): { node: HTMLElement; press: (n: number) => void } {
  const { game } = ui;
  const known = (id: AbilityId): boolean => game.derived.abilities.includes(id);
  const cast = (id: AbilityId): void => {
    if (!known(id)) return;
    if (!useAbility(game, id, true) && game.state.act.phase !== 'fight') ui.say('Nothing to use it on right now.');
  };
  const node = el('div', 'abilities');
  ABILITY_IDS.forEach((id, n) => {
    // What it is depends on what is in the hand, so it is looked up every time.
    const a = (): Ability => game.ability(id);
    const arm = (): string => game.state.gear.weapon?.kind ?? 'sword';
    const b = button('slot ability', () => cast(id));
    b.append(
      live.part(
        () => `${known(id)}/${isTreasure(id) ? '' : arm()}`,
        () => {
          const face = icon(known(id) || !isTreasure(id) ? sprite(a().icon) : 'question');
          if (!known(id)) face.classList.add('ghost');
          return face;
        },
        'part',
      ),
      el('kbd', '', String((n + 1) % 10)),
    );
    const shade = el('span', 'shade');
    b.append(shade);
    live.watch(
      () => Math.round((1 - game.ready(id)) * 20),
      (v) => (shade.style.height = `${v * 5}%`),
    );
    live.toggle(b, 'locked', () => !known(id));
    live.toggle(b, 'now', () => {
      const { foe } = game.state.act;
      if (!foe?.windup || !known(id) || game.ready(id) < 1) return false;
      return id === 'shield' || (game.state.task.kind === 'dungeon' && REGIONS[game.state.task.region]?.dungeon.treasure === id);
    });
    tip(b, () =>
      known(id)
        ? [
            el('b', '', a().name),
            a().text,
            el(
              'small',
              '',
              `${a().power ? `${a().power} times a blow, ` : ''}ready every ${Math.round(game.cooldown(id))}s. Key ${(n + 1) % 10}${id === 'shield' ? ' or space' : ''}.`,
            ),
          ]
        : [
            isTreasure(id)
              ? 'Somewhere, a chest has this in it'
              : `${a().name}: learned at ${isMage(game.state) ? 'Magic' : 'Attack'} ${ART_LEVEL[id]}`,
          ],
    );
    live.watch(
      () => a().name,
      (name) => b.setAttribute('aria-label', name),
    );
    node.append(b);
  });
  return { node, press: (n) => cast(ABILITY_IDS[n] as AbilityId) };
}

/** The spell in the staff, and the runes there are for it. */
function staff(ui: Ui, live: Live): HTMLElement {
  const { game } = ui;
  const spell = (): number => game.derived.spell ?? SPARK;
  const runes = (): number => game.state.bank[materialId('rune', spell())] ?? 0;
  const node = tip(
    el(
      'button',
      'purse-item',
      live.part(spell, () => icon(spellSprite(spell()))),
      live.text(() => (spell() === SPARK ? '' : short(runes()))),
    ),
    () => [
      el('b', '', spellName(spell())),
      spell() === SPARK
        ? 'No runes left. A spark is free, and feels like it.'
        : `${short(runes())} ${materialName(materialId('rune', spell()), runes()).toLowerCase()} left`,
      el('small', '', 'Choose your spells under Magic'),
    ],
  );
  node.type = 'button';
  node.addEventListener('click', () => ui.open('skills', 'magic'));
  live.toggle(node, 'low', () => runes() < 5);
  return live.show(node, () => game.derived.spell !== null);
}

function food(ui: Ui, live: Live): HTMLElement {
  const { state } = ui.game;
  const meals = (): number => MEAL_HEALS.reduce((sum, _, t) => sum + (state.bank[materialId('meal', t)] ?? 0), 0);
  const best = (): number => MEAL_HEALS.reduce((top, _, t) => (state.bank[materialId('meal', t)] ? t : top), 0);
  const node = tip(
    el(
      'div',
      'purse-item',
      live.part(best, () => icon(sprite(materialId('meal', best())))),
      live.text(() => short(meals())),
    ),
    () => ['Meals packed. The hero eats when hurt.'],
  );
  live.toggle(node, 'low', () => meals() < 5);
  return node;
}

/** The skills a task trains. */
function training(ui: Ui): SkillId[] {
  const { task, stance, gear } = ui.game.state;
  if (task.kind === 'job') return [JOBS[task.job].skill];
  if (task.kind === 'forge') return ['smith'];
  const arm: SkillId = isMage({ gear }) ? 'magic' : 'attack';
  return stance === 'bold' ? [arm, 'health'] : stance === 'wary' ? ['defence', 'health'] : [arm, 'defence', 'health'];
}

/** What the hero is doing, how the work is coming along, and what it teaches. */
function doing(ui: Ui, live: Live): HTMLElement {
  const { game } = ui;
  const { state } = game;
  // Experience a minute, measured, so that it is right whatever helps or hinders.
  const gauges = new Map<SkillId, { time: number; xp: number; pace: number }>();
  const pace = (id: SkillId): number => {
    const g = gauges.get(id) ?? { time: state.time, xp: state.xp[id], pace: 0 };
    gauges.set(id, g);
    const passed = state.time - g.time;
    if (passed >= 12) {
      const now = (state.xp[id] - g.xp) / passed;
      Object.assign(g, { time: state.time, xp: state.xp[id], pace: g.pace && passed < 20 ? g.pace * 0.6 + now * 0.4 : now });
    }
    return g.pace;
  };
  const left = (id: SkillId): string => {
    const level = game.derived.levels[id];
    if (level >= MAX_LEVEL) return 'As far as it goes';
    const speed = pace(id);
    return speed > 0
      ? `Level ${level + 1} in about ${span(((LEVEL_XP[level + 1] as number) - state.xp[id]) / speed)}`
      : 'Hard to say how long yet';
  };
  const worth = (id: SkillId): number => {
    const { task } = state;
    if (task.kind === 'job' || task.kind === 'forge') return interest(game, id, task.tier);
    return foeInterest(game, id, task.kind === 'field' ? task.field : task.region * 3 + 2);
  };
  return live.part(
    () => `${JSON.stringify(state.task)}/${training(ui).join()}`,
    (inner) => {
      const { title, icon: face } = taskWords(state.task);
      const chips = training(ui).map((id) => {
        const chip = tip(
          el(
            'button',
            'chip-skill',
            icon(sprite(SKILLS[id].icon), 1),
            inner.text(() => {
              pace(id);
              return game.derived.levels[id];
            }),
            inner.bar('thin', () => levelShare(state.xp[id], game.derived.levels[id])),
          ),
          () => [el('b', '', `${SKILLS[id].name} ${game.derived.levels[id]}`), left(id), lessonWords(worth(id))],
        );
        chip.type = 'button';
        chip.addEventListener('click', () => ui.open('skills', id));
        inner.watch(
          () => lessonStep(worth(id)),
          (step) => (chip.dataset.lesson = String(step)),
        );
        return chip;
      });
      const steady = state.task.kind === 'job' || state.task.kind === 'forge';
      return el(
        'div',
        'doing',
        icon(face),
        el(
          'div',
          'grow',
          el('b', '', title),
          steady
            ? inner.bar('thin gold', () => (state.act.phase === 'work' ? 1 - state.act.left / state.act.total : 0))
            : inner.text(
                () =>
                  ({ walk: 'On the way', fight: 'Fighting', open: 'Opening a chest', down: 'Getting up again', work: '' })[state.act.phase],
                'faint',
              ),
        ),
        ...chips,
      );
    },
  );
}

/** Potions at work, with the time they have left. */
function flasks(ui: Ui, live: Live): HTMLElement {
  const { state } = ui.game;
  return live.part(
    () => state.flasks.map((f) => f.tier).join(),
    (inner) =>
      state.flasks.map((f) =>
        tip(
          el(
            'div',
            'purse-item',
            icon(sprite(materialId('potion', f.tier)), 1),
            inner.text(() => `${Math.ceil(f.left / 60)}m`, 'faint'),
          ),
          () => [materialName(materialId('potion', f.tier)), el('small', '', `More ${POTIONS[f.tier]?.text}`)],
        ),
      ),
    'part',
  );
}

/** Hearts, purse and what to do next. */
export function hud(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const fairies = live.show(
    tip(
      el(
        'div',
        'purse-item',
        icon('bottle'),
        live.text(() => `${state.fairies}/${state.bottles}`),
      ),
      () => ['Bottled fairies. One picks you up when you fall. Wisps refill the bottles.'],
    ),
    () => state.bottles > 0,
  );
  const gold = el(
    'div',
    'gold-line',
    icon('coin'),
    live.text(() => short(state.gold), 'gold-count'),
    live.text(() => (game.derived.rate ? `+${short(game.derived.rate * 60, 1)}/min` : ''), 'faint'),
  );
  const status = el(
    'div',
    'status',
    hearts(ui, live),
    el('div', 'purse', flasks(ui, live), staff(ui, live), food(ui, live), fairies, gold),
  );

  const errand = live.part(
    () => state.quest,
    (inner) => {
      const quest = currentQuest(game);
      if (!quest) return null;
      const parts = (): readonly [number, number] => quest.progress(state, game.derived);
      const text = el('button', 'errand-text', el('b', '', quest.title), el('span', '', quest.text));
      text.type = 'button';
      text.addEventListener('click', () => {
        ui.open(quest.at, quest.show);
        ui.click();
      });
      const claim = button(
        'gold',
        () => {
          if (claimQuest(game)) ui.click();
          live.update();
        },
        'Claim',
      );
      inner.show(claim, () => questReady(game));
      const progress = inner.show(
        inner.bar(
          'slim gold',
          () => parts()[0] / parts()[1],
          () => `${short(Math.min(parts()[0], parts()[1]))} / ${short(parts()[1])}`,
        ),
        () => !questReady(game),
      );
      tip(text, () => [el('small', '', 'Reward'), rewardWords(quest.reward)]);
      return el('div', 'errand', icon('scroll'), text, el('div', 'errand-end', progress, claim));
    },
    'part',
  );
  return [status, doing(ui, live), errand];
}

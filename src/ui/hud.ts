import { button, el, type Live } from '../core/dom.ts';
import { short } from '../core/format.ts';
import { ABILITIES, ABILITY_IDS, type AbilityId } from '../game/content/abilities.ts';
import { MEAL_HEALS, materialId } from '../game/content/materials.ts';
import { HEART } from '../game/derive.ts';
import { useAbility } from '../game/systems/combat.ts';
import { claimQuest, currentQuest, questReady } from '../game/systems/trade.ts';
import { abilitySprite, sprite } from '../scene/look.ts';
import type { Ui } from './context.ts';
import { icon } from './icon.ts';
import { showPage } from './panels/parts.ts';
import { tip } from './tooltip.ts';
import { rewardWords } from './words.ts';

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
    const a = ABILITIES[id];
    const b = button('slot ability', () => cast(id));
    b.append(
      live.part(
        () => (known(id) ? 1 : 0),
        () => {
          const face = icon(known(id) || id === 'spin' ? abilitySprite(id) : 'question');
          if (!known(id)) face.classList.add('ghost');
          return face;
        },
        'part',
      ),
      el('kbd', '', String(n + 1)),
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
      return (
        id === 'shield' ||
        (game.state.task.kind === 'dungeon' && ['bomb', 'bow', 'grapnel', 'lamp', 'handbell'][game.state.task.region] === id)
      );
    });
    tip(b, () =>
      known(id)
        ? [
            el('b', '', a.name),
            a.text,
            el(
              'small',
              '',
              `${a.power ? `${a.power} times a blow, ` : ''}ready every ${Math.round(a.cooldown * game.derived.cooldown)}s. Key ${n + 1}${id === 'shield' ? ' or space' : ''}.`,
            ),
          ]
        : [id === 'spin' ? 'Learned at Swordplay 5' : 'Somewhere, a chest has this in it'],
    );
    b.setAttribute('aria-label', a.name);
    node.append(b);
  });
  return { node, press: (n) => cast(ABILITY_IDS[n] as AbilityId) };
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
    live.text(() => `+${short(game.derived.rate, 1)}/s`, 'faint'),
  );
  const status = el('div', 'status', hearts(ui, live), el('div', 'purse', food(ui, live), fairies, gold));

  const errand = live.part(
    () => state.quest,
    (inner) => {
      const quest = currentQuest(game);
      if (!quest) return null;
      const parts = (): readonly [number, number] => quest.progress(state, game.derived);
      const text = el('button', 'errand-text', el('b', '', quest.title), el('span', '', quest.text));
      text.type = 'button';
      text.addEventListener('click', () => {
        if (quest.title === 'Sharp Enough') showPage('hero', 'Fittings');
        ui.open(quest.at);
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
  return [status, errand];
}

import { button, el, type Live } from '../../core/dom.ts';
import { short } from '../../core/format.ts';
import { ABILITIES } from '../../game/content/abilities.ts';
import { FIELDS_PER_REGION, foeGold, REGIONS } from '../../game/content/world.ts';
import { DANGERS, outlook } from '../../game/odds.ts';
import type { Task } from '../../game/state.ts';
import { sprite } from '../../scene/look.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { field, region } from '../words.ts';
import { heading, note } from './parts.ts';

let shown = -1;
/** Turns the page when a new region opens. */
export function showRegion(i: number): void {
  shown = i;
}
const same = (a: Task, b: Task): boolean => JSON.stringify(a) === JSON.stringify(b);

function goButton(ui: Ui, live: Live, task: Task, label: string): HTMLButtonElement {
  const { game } = ui;
  const b = button('go', () => {
    ui.click();
    if (!game.setTask(task)) ui.say(game.refusal(task) ?? '');
  });
  live.watch(
    () => (same(game.state.task, task) ? 'Here' : label),
    (text) => (b.textContent = text),
  );
  live.toggle(b, 'on', () => same(game.state.task, task));
  return live.enable(b, () => game.refusal(task) === null);
}

function fieldRow(ui: Ui, live: Live, index: number): HTMLElement {
  const { game } = ui;
  const { state } = game;
  const f = field(index);
  if (!game.fieldOpen(index)) {
    const before = field(index - 1);
    return el(
      'article',
      'row closed',
      el('div', 'plate', icon('lock')),
      el('div', 'grow', el('b', '', 'Not open yet'), el('small', '', `Clear ${before.name} first`)),
    );
  }
  const danger = el('span', 'danger');
  live.watch(
    () => outlook(game, index).danger,
    (d) => {
      danger.textContent = DANGERS[d];
      danger.className = `danger d${d}`;
    },
  );
  tip(danger, () => {
    const o = outlook(game, index);
    return [`${o.seconds.toFixed(1)}s a fight, costing ${Math.round(o.cost * 100)}% of your health`];
  });
  const cleared = (): boolean => (state.kills[index] as number) >= f.clear;
  const secret = tip(
    live.show(icon('question', 1), () => !state.secrets.includes(index)),
    () => [
      f.secret.text,
      el(
        'small',
        '',
        state.treasures.includes(f.secret.tool)
          ? `Your ${ABILITIES[f.secret.tool].name} should do it. Click it in the picture.`
          : 'You have nothing for that yet.',
      ),
    ],
  );
  const row = el(
    'article',
    'row',
    el('div', 'plate', icon(sprite(f.monster.id))),
    el(
      'div',
      'grow',
      el('b', '', f.name, ' ', secret),
      el('small', '', `${f.monster.name}s, about ${short(foeGold(index), 1)} gold each  `, danger),
      live.show(
        live.bar(
          'slim',
          () => (state.kills[index] as number) / f.clear,
          () => `${Math.min(f.clear, state.kills[index] as number)} / ${f.clear}`,
        ),
        () => !cleared(),
      ),
      live.show(
        live.text(() => `${short(state.kills[index] as number)} seen off`, 'faint'),
        cleared,
      ),
    ),
    goButton(ui, live, { kind: 'field', field: index }, 'Go'),
  );
  live.toggle(row, 'here', () => same(state.task, { kind: 'field', field: index }));
  return row;
}

function dungeonCard(ui: Ui, live: Live, index: number): HTMLElement {
  const { game } = ui;
  const { state } = game;
  const { dungeon } = region(index);
  const open = game.dungeonOpen(index);
  const beaten = (state.bosses[index] as number) > 0;
  const portrait = icon(sprite(dungeon.boss.id));
  if (!beaten) portrait.classList.add('unknown');
  const last = (index + 1) * FIELDS_PER_REGION - 1;
  const danger = el('span', 'danger');
  live.watch(
    () => outlook(game, last, true).danger,
    (d) => {
      danger.textContent = DANGERS[d];
      danger.className = `danger d${d}`;
    },
  );
  const again = el('label', 'check', Object.assign(el('input'), { type: 'checkbox', checked: state.options.repeat }), 'Go again when done');
  again.querySelector('input')?.addEventListener('change', (e) => (state.options.repeat = (e.target as HTMLInputElement).checked));
  return el(
    'article',
    'dungeon',
    el('div', 'portrait', portrait),
    el(
      'div',
      'grow',
      el('b', 'title', dungeon.name),
      beaten
        ? el('small', '', dungeon.boss.name)
        : el(
            'small',
            '',
            open ? 'Something large is breathing down there.' : `Locked. One of the ${field(last).monster.name}s has the ${dungeon.key}.`,
          ),
      beaten ? el('small', 'quote', dungeon.boss.title) : null,
      open
        ? el(
            'small',
            '',
            beaten ? live.text(() => `Beaten ${short(state.bosses[index] as number)} times  `) : 'A guardian, and a chest  ',
            danger,
          )
        : null,
      beaten ? again : null,
    ),
    open ? goButton(ui, live, { kind: 'dungeon', region: index }, 'Enter') : icon('lock'),
  );
}

export const worldPanel: PanelBuilder = (ui, live) => {
  const { game } = ui;
  const { state } = game;
  const home = (): number =>
    state.task.kind === 'field' ? Math.floor(state.task.field / FIELDS_PER_REGION) : state.task.kind === 'dungeon' ? state.task.region : 0;
  if (shown < 0) shown = home();
  const strip = el('nav', 'regions');
  REGIONS.forEach((r, i) => {
    const b = button('', () => {
      shown = i;
      ui.click();
      live.update();
    });
    b.append(
      live.part(
        () => (game.regionOpen(i) ? ((state.bosses[i] as number) > 0 ? 2 : 1) : 0),
        () => {
          const face = icon(game.regionOpen(i) ? 'bell' : 'lock');
          if (!state.bosses[i]) face.classList.add('ghost');
          return face;
        },
        'part',
      ),
    );
    b.setAttribute('aria-label', r.name);
    tip(b, () => [
      el('b', '', game.regionOpen(i) ? r.name : 'Beyond the hills'),
      el(
        'small',
        '',
        !game.regionOpen(i)
          ? `Bring back the ${region(i - 1).dungeon.boss.bell} first`
          : state.bosses[i]
            ? `The ${r.dungeon.boss.bell} is ringing`
            : `The ${r.dungeon.boss.bell} is silent`,
      ),
    ]);
    live.toggle(b, 'on', () => shown === i);
    strip.append(b);
  });
  const place = live.part(
    () =>
      `${shown}/${(state.bosses[shown] ?? 0) > 0}/${game.dungeonOpen(shown)}/${[0, 1, 2].map((i) => game.fieldOpen(shown * FIELDS_PER_REGION + i))}`,
    (inner) => {
      const r = region(shown);
      if (!game.regionOpen(shown))
        return [heading('Beyond the hills'), note(`The road is shut until the ${region(shown - 1).dungeon.boss.bell} rings again.`)];
      return [
        heading(r.name),
        note(r.text),
        ...r.fields.map((_, i) => fieldRow(ui, inner, shown * FIELDS_PER_REGION + i)),
        dungeonCard(ui, inner, shown),
      ];
    },
    'stack',
  );
  const bounty = live.part(
    () => state.bounty?.field ?? -1,
    (inner) => {
      const b = state.bounty;
      if (!b) return null;
      const f = field(b.field);
      return el(
        'article',
        'row bounty',
        el('div', 'plate', icon('scroll')),
        el(
          'div',
          'grow',
          el('b', '', `Wanted: ${f.monster.name}s`),
          el('small', '', `Last seen: ${f.name}`),
          inner.bar(
            'slim gold',
            () => (state.bounty ? state.bounty.have / state.bounty.need : 0),
            () => `${state.bounty?.have ?? 0} / ${state.bounty?.need ?? 0}`,
          ),
        ),
        goButton(ui, inner, { kind: 'field', field: b.field }, 'Go'),
      );
    },
  );
  return [strip, place, bounty];
};

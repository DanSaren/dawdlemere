import atlasOfWorld from '../../assets/world.json';
import { button, el, type Live } from '../../core/dom.ts';
import { short, times } from '../../core/format.ts';
import { TREASURE } from '../../game/content/abilities.ts';
import { JOBS, type JobId, jobXp, materialId, materialName } from '../../game/content/materials.ts';
import { spotIn } from '../../game/content/secrets.ts';
import { levelOf, levelOfField, tierOfField } from '../../game/content/tiers.ts';
import { FIELDS_PER_REGION, foeGold, REGIONS } from '../../game/content/world.ts';
import { DANGERS, outlook } from '../../game/odds.ts';
import type { Task } from '../../game/state.ts';
import { bountyGold } from '../../game/systems/combat.ts';
import { interest, stock } from '../../game/systems/growth.ts';
import { currentQuest } from '../../game/systems/trade.ts';
import { heroKey, sprite } from '../../scene/look.ts';
import { roomFor, roomUrl } from '../../scene/rooms.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { likeness } from '../portrait.ts';
import { tip } from '../tooltip.ts';
import { field, region } from '../words.ts';
import { counter, dark, fact, lessonWords, paper, pip, sameTask, send, tile } from './parts.ts';

type Place = keyof typeof atlasOfWorld.places;
const PLACES = Object.keys(atlasOfWorld.places) as Place[];
const [WIDE, HIGH] = atlasOfWorld.size as [number, number];
const share = (x: number, y: number): string => `left:${(x / WIDE) * 100}%;top:${(y / HIGH) * 100}%`;
/** The map as it is known with one land open, with two, and so on. */
const sheets = import.meta.glob<string>('../../assets/world-*.png', { eager: true, query: '?url', import: 'default' });
const GATHERING: readonly JobId[] = ['wood', 'mine', 'fish', 'rune'];

let picked: Place | null = null;
/** Points at a place, from outside. Errands call dungeons by their own name. */
export function showPlace(name: string): void {
  const place = name.replace('dungeon', 'hall') as Place;
  if (PLACES.includes(place)) picked = place;
}

const numberOf = (place: Place): number => Number(place.split('-')[1]) - 1;
const kindOf = (place: Place): string => place.split('-')[0] as string;
const regionOfPlace = (place: Place): number =>
  kindOf(place) === 'field' ? Math.floor(numberOf(place) / FIELDS_PER_REGION) : place.includes('-') ? numberOf(place) : 0;
const fieldTask = (index: number): Task => ({ kind: 'field', field: index });

function whereIs(ui: Ui): Place {
  const room = roomFor(ui.game.state.task, 0).replace('lair', 'hall') as Place;
  return PLACES.includes(room) ? room : 'village';
}
function isOpen(ui: Ui, place: Place): boolean {
  const { game } = ui;
  const kind = kindOf(place);
  return kind === 'field'
    ? game.fieldOpen(numberOf(place))
    : kind === 'hall'
      ? game.dungeonOpen(numberOf(place))
      : game.regionOpen(regionOfPlace(place));
}

/** A coloured word for how a fight there would go. */
function dangerWord(ui: Ui, live: Live, index: number, boss = false): HTMLElement {
  const word = el('b', 'danger');
  live.watch(
    () => outlook(ui.game, index, boss).danger,
    (d) => {
      word.textContent = DANGERS[d];
      word.className = `danger d${d}`;
    },
  );
  return tip(word, () => {
    const o = outlook(ui.game, index, boss);
    return [
      `About ${Math.round(o.seconds)}s a fight, costing ${Math.round(o.cost * 100)}% of your health`,
      el('small', '', 'Better gear and levels bring this down'),
    ];
  });
}

const picture = (room: string, title: string, ...things: (Node | null)[]): HTMLElement => {
  const node = el('div', 'postcard', el('h2', '', title), ...things);
  node.style.backgroundImage = `url("${roomUrl(room)}")`;
  return node;
};
function travel(ui: Ui, live: Live, task: Task, label: string, here: string): HTMLButtonElement {
  const b = button('gold wide', () => send(ui, task));
  live.watch(
    () => (sameTask(ui.game.state.task, task) ? here : label),
    (text) => (b.textContent = text),
  );
  return live.enable(b, () => !sameTask(ui.game.state.task, task) && ui.game.refusal(task) === null);
}

function fieldCard(ui: Ui, live: Live, index: number): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const f = field(index);
  const room = `field-${index + 1}`;
  const tier = tierOfField(index);
  const elite = icon(sprite(`elite-${f.monster.id}`));
  dark(elite, !state.elites[index]);
  const spot = spotIn(room);
  const foes = el('div', 'standing', icon(sprite(f.monster.id)), icon(sprite(f.monster.id)), icon(sprite(f.monster.id)));
  const cleared = (): boolean => (state.kills[index] as number) >= f.clear;
  return [
    picture(room, f.name, foes),
    travel(ui, live, fieldTask(index), 'Go there and fight', 'Fighting here'),
    el(
      'div',
      'facts',
      fact('skill-sword', `${f.monster.name}s, level ${levelOfField(index)}  `, dangerWord(ui, live, index)),
      fact('coin', `About ${short(foeGold(index), 1)} gold each`),
      fact(sprite(materialId('hide', tier)), `${materialName(materialId('hide', tier), 2)}, and whatever they swallowed`),
      state.elites[index] ? fact('crown', `Home of ${f.elite.name}`) : fact('crown', 'They say one of them has a name'),
      spot && !state.spots.includes(room)
        ? tip(
            fact('question', state.treasures.includes(spot.tool) ? `Your ${TREASURE[spot.tool].name} would do something here` : spot.text),
            () => [spot.text, el('small', '', 'Look for it in the picture, and click it')],
          )
        : el('span'),
    ),
    live.show(
      live.bar(
        'slim',
        () => (state.kills[index] as number) / f.clear,
        () => `${Math.min(f.clear, state.kills[index] as number)} of ${f.clear} until the road goes on`,
      ),
      () => !cleared(),
    ),
    live.show(
      live.text(() => `${short(state.kills[index] as number)} seen off so far`, 'faint'),
      cleared,
    ),
  ];
}

function dungeonCard(ui: Ui, live: Live, index: number): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const { dungeon } = region(index);
  const beaten = (state.bosses[index] as number) > 0;
  const last = (index + 1) * FIELDS_PER_REGION - 1;
  const again = el('label', 'check', Object.assign(el('input'), { type: 'checkbox', checked: state.options.repeat }), 'Go again when done');
  again.querySelector('input')?.addEventListener('change', (e) => (state.options.repeat = (e.target as HTMLInputElement).checked));
  const treasure = TREASURE[dungeon.treasure];
  return [
    picture(`lair-${index + 1}`, dungeon.name, el('div', 'standing one', dark(icon(sprite(dungeon.boss.id)), !beaten))),
    travel(ui, live, { kind: 'dungeon', region: index }, 'Go down', 'Down there now'),
    el(
      'div',
      'facts',
      fact(
        'skill-hunt',
        beaten ? `${dungeon.boss.name}. ${dungeon.boss.title}.  ` : 'Something large is breathing down there  ',
        dangerWord(ui, live, last, true),
      ),
      state.treasures.includes(dungeon.treasure)
        ? fact(sprite(treasure.icon), `You found the ${treasure.name} here`)
        : fact('question', 'A chest, and something in it that you will need'),
      beaten
        ? fact(
            'bell',
            live.text(() => `Beaten ${times(state.bosses[index] as number)}. The ${dungeon.boss.bell} rings.`),
          )
        : fact('bell', `It took the ${dungeon.boss.bell}`),
    ),
    beaten ? again : el('p', 'note', 'Take meals. When it draws breath, raise your shield.'),
  ];
}

/** Everything that can be gathered in a land, two tiers of four kinds. */
function workCard(ui: Ui, live: Live, index: number): HTMLElement[] {
  const { game } = ui;
  const grid = el('div', 'tiles eight');
  for (const tier of [index * 2, index * 2 + 1])
    for (const job of GATHERING) {
      const id = materialId(JOBS[job].makes, tier);
      const task: Task = { kind: 'job', job, tier };
      const { skill } = JOBS[job];
      const able = (): boolean => game.derived.levels[skill] >= levelOf(tier);
      const t = tile(
        sprite(id),
        materialName(id),
        () => {
          send(ui, task);
          live.update();
        },
        counter(live, () => stock(game, id)),
        pip(live, () => (able() ? interest(game, skill, tier) : 0)),
      );
      live.toggle(t, 'locked', () => !able());
      live.toggle(t, 'on', () => sameTask(game.state.task, task));
      grid.append(
        tip(t, () => [
          el('b', '', materialName(id)),
          able()
            ? el('span', '', `${jobXp(job, tier)} experience. `, lessonWords(interest(game, skill, tier)))
            : el('span', 'bad', `Needs level ${levelOf(tier)}, you are at ${game.derived.levels[skill]}`),
        ]),
      );
    }
  return [
    picture(
      `work-${index + 1}`,
      ['Orchard Edge', 'Gloaming Clearing', 'Steam Terraces', 'Willow Bank', 'Whitepine Shelf'][index] as string,
    ),
    el('p', 'note', 'Trees, rocks, water and an old stone. Choose what to bring home.'),
    grid,
  ];
}

function closedCard(place: Place): HTMLElement[] {
  const index = numberOf(place);
  if (kindOf(place) === 'field' && index % FIELDS_PER_REGION)
    return [el('h2', '', 'Not open yet'), fact('lock', `See off enough foes at ${field(index - 1).name} first`)];
  if (kindOf(place) === 'hall' && index >= 0) {
    const { dungeon } = region(index);
    return [
      el('h2', '', dungeon.name),
      fact(
        'lock',
        `One of the ${field((index + 1) * FIELDS_PER_REGION - 1).monster.name}s at ${field((index + 1) * FIELDS_PER_REGION - 1).name} has the ${dungeon.key}`,
      ),
    ];
  }
  return [
    el('h2', '', 'Not on the map yet'),
    fact('lock', `The road is shut until the ${region(regionOfPlace(place) - 1).dungeon.boss.bell} rings again`),
  ];
}

function card(ui: Ui, live: Live, place: Place): HTMLElement[] {
  const kind = kindOf(place);
  if (kind === 'village')
    return [
      picture('village', 'Dawdlemere'),
      el('p', 'note', 'Home. Everything that is built here helps you out there.'),
      button('gold wide', () => ui.open('village'), 'See the village'),
    ];
  if (kind === 'farm')
    return [
      picture('farm', 'The Field'),
      el('p', 'note', 'Plant something. It grows while the hero is elsewhere, and faster while they help.'),
      button('gold wide', () => ui.open('skills', 'farm'), 'See the crops'),
    ];
  if (kind === 'workshop')
    return [
      picture('workshop', 'The Workshop'),
      el('p', 'note', 'An anvil, a hearth and a cauldron, all of them warm.'),
      el(
        'div',
        'buttons even',
        ...(['smith', 'cook', 'brew'] as const).map((id) =>
          button('', () => ui.open('skills', id), icon(sprite(`skill-${id}`), 1), { smith: 'Forge', cook: 'Cook', brew: 'Brew' }[id]),
        ),
      ),
    ];
  if (kind === 'field' && isOpen(ui, place)) return fieldCard(ui, live, numberOf(place));
  if (kind === 'hall' && isOpen(ui, place)) return dungeonCard(ui, live, numberOf(place));
  if (kind === 'work' && isOpen(ui, place)) return workCard(ui, live, numberOf(place));
  return closedCard(place);
}

const landName = (index: number): string => region(index).name.replace(/^The /, '');
/** What a place is called, as far as the hero knows. */
function nameOf(ui: Ui, place: Place): string {
  const n = numberOf(place);
  switch (kindOf(place)) {
    case 'field':
      return isOpen(ui, place) ? field(n).name : 'Not open yet';
    case 'hall':
      return region(n).dungeon.name;
    case 'work':
      return region(n).name;
    case 'farm':
      return 'The Field';
    case 'workshop':
      return 'The Workshop';
    default:
      return 'Dawdlemere';
  }
}
/** One line on what there is to do. */
function purpose(ui: Ui, place: Place): HTMLElement {
  const n = numberOf(place);
  const kind = kindOf(place);
  if (kind === 'field' || kind === 'hall') {
    if (!isOpen(ui, place)) return el('span', 'bad', 'Still locked');
    const { danger } = outlook(ui.game, kind === 'hall' ? (n + 1) * FIELDS_PER_REGION - 1 : n, kind === 'hall');
    return el('span', '', kind === 'hall' ? 'Dungeon. ' : `${field(n).monster.name}s. `, el('b', `danger d${danger}`, DANGERS[danger]));
  }
  return el('span', '', { work: 'Wood, ore, fish and runes', farm: 'Crops', workshop: 'Forge, cook and brew', village: 'Home' }[kind]);
}

/**
 * Something on the map that can be pressed. All of them look alike in one way
 * and only they do: a figure on a round base, or a signboard for a whole land.
 */
function mark(ui: Ui, live: Live, place: Place): HTMLElement {
  const { game } = ui;
  const { state } = game;
  const kind = kindOf(place);
  const n = numberOf(place);
  const b = button(`mark ${kind}`, () => {
    picked = place;
    ui.click();
    live.update();
  });
  const [x, y] = atlasOfWorld.places[place] as [number, number];
  b.style.cssText = share(x, y);
  const put = (what: HTMLElement, name: string): HTMLElement => {
    what.classList.add(name);
    return what;
  };
  if (kind === 'work') b.append(icon(sprite('map-tools')), el('span', '', landName(n)));
  else {
    const size = kind === 'field' ? 'small' : kind === 'village' || kind === 'farm' ? 'village' : 'large';
    b.style.setProperty('--base', `${atlasOfWorld.bases[size]}`);
    const danger = (): number => outlook(game, kind === 'hall' ? (n + 1) * FIELDS_PER_REGION - 1 : n, kind === 'hall').danger;
    const fights = kind === 'field' || kind === 'hall';
    const rim = (): string => (!isOpen(ui, place) ? 'shut' : fights ? `${danger()}` : 'home');
    live.watch(rim, () => {
      const open = isOpen(ui, place);
      const figure =
        kind === 'field' ? sprite(open ? field(n).monster.id : 'lock') : sprite(`map-${place}${kind === 'hall' && open ? '-lit' : ''}`);
      b.replaceChildren(
        put(icon(sprite(`map-${size}-${rim()}`)), 'base'),
        put(icon(figure), 'figure'),
        ...(kind === 'hall' && !open ? [put(icon(sprite('lock')), 'padlock')] : []),
        ...(kind === 'hall' ? [live.show(put(icon(sprite('map-bell')), 'badge'), () => (state.bosses[n] as number) > 0)] : []),
        ...(kind === 'field' ? [live.show(put(icon(sprite('map-notice')), 'badge'), () => state.bounty?.field === n)] : []),
      );
    });
    live.toggle(b, 'shut', () => !isOpen(ui, place));
  }
  live.watch(
    () => nameOf(ui, place),
    (name) => b.setAttribute('aria-label', name),
  );
  live.toggle(b, 'on', () => picked === place);
  live.toggle(b, 'wanted', () => currentQuest(game)?.show?.replace('dungeon', 'hall') === place && currentQuest(game)?.at === 'map');
  live.show(b, () => !place.includes('-') || game.regionOpen(regionOfPlace(place)));
  return tip(b, () => [el('b', '', nameOf(ui, place)), purpose(ui, place)]);
}

/** Where the hero stands: at the edge of a base, or next to a signboard. */
function besides(place: Place): [x: number, y: number] {
  const [x, y] = atlasOfWorld.places[place] as [number, number];
  const kind = kindOf(place);
  if (kind === 'work') return [x < WIDE / 2 ? x + 35 : x - 35, y + 6];
  return kind === 'field' || kind === 'hall' ? [x - 14, y + 4] : [x - 12, y + 7];
}

function bounty(ui: Ui, live: Live): HTMLElement {
  const { game } = ui;
  const { state } = game;
  return live.part(
    () => state.bounty?.field ?? -1,
    (inner) => {
      const b = state.bounty;
      if (!b) return null;
      const f = field(b.field);
      const face = el('div', 'plate', icon(sprite(f.monster.id)));
      return paper(
        'wanted',
        face,
        el(
          'div',
          'grow',
          el('b', '', `Wanted: ${b.need} ${f.monster.name}s`),
          el('small', '', `${f.name}. Pays ${short(bountyGold(ui.game, b.field, b.need))} gold and a few things.`),
          inner.bar(
            'slim gold',
            () => (state.bounty ? state.bounty.have / state.bounty.need : 0),
            () => `${state.bounty?.have ?? 0} / ${state.bounty?.need ?? 0}`,
          ),
        ),
        inner.enable(
          button(
            '',
            () => {
              picked = `field-${b.field + 1}` as Place;
              send(ui, fieldTask(b.field));
              live.update();
            },
            'Hunt',
          ),
          () => !sameTask(state.task, fieldTask(b.field)),
        ),
      );
    },
  );
}

export const mapPanel: PanelBuilder = (ui, live) => {
  const { game } = ui;
  picked ??= whereIs(ui);
  const land = el('div', 'land');
  live.watch(
    () => REGIONS.filter((_, i) => game.regionOpen(i)).length,
    (known) => (land.style.backgroundImage = `url("${sheets[`../../assets/world-${known}.png`]}")`),
  );
  land.style.aspectRatio = `${WIDE} / ${HIGH}`;
  land.append(...PLACES.map((p) => mark(ui, live, p)));
  const you = el('span', 'you');
  live.watch(
    () => heroKey(game.state),
    () => you.replaceChildren(likeness(game.state)),
  );
  live.watch(
    () => whereIs(ui),
    (place) => {
      const [x, y] = besides(place);
      you.style.left = `${(x / WIDE) * 100}%`;
      you.style.top = `${(y / HIGH) * 100}%`;
    },
  );
  land.append(you);
  const sheet = live.part(
    () =>
      `${picked}/${picked && isOpen(ui, picked)}/${game.state.treasures.length}/${game.state.spots.length}/${game.state.elites.filter(Boolean).length}/${game.derived.bells}`,
    (inner) => paper('sheet', ...card(ui, inner, picked as Place)),
  );
  return [el('div', 'atlas', land), sheet, bounty(ui, live)];
};

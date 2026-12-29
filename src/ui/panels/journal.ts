import { el, type Live } from '../../core/dom.ts';
import { percent, short, span, times } from '../../core/format.ts';
import { ABILITIES } from '../../game/content/abilities.ts';
import { PERKS, STATS, UNIQUES, type Unique } from '../../game/content/items.ts';
import { PETS } from '../../game/content/pets.ts';
import { DEED_IDS, DEEDS, SECRET_WISDOM, SECRETS, SONG_IDS, SONGS, SPOTS } from '../../game/content/secrets.ts';
import { TRINKET_IDS, TRINKETS, type Trinket } from '../../game/content/trinkets.ts';
import { CURIO_STARS, FIELDS, TRAITS } from '../../game/content/world.ts';
import { curioStars } from '../../game/derive.ts';
import { hasPipe } from '../../game/systems/magic.ts';
import { curioSprite, itemSprite, sprite } from '../../scene/look.ts';
import { ROOM_H, ROOM_W, roomUrl } from '../../scene/rooms.ts';
import type { PanelBuilder, Ui } from '../context.ts';
import { icon } from '../icon.ts';
import { tip } from '../tooltip.ts';
import { field, region, roomName } from '../words.ts';
import { dark, heading, note, pages, paper, stars } from './parts.ts';

const count = (live: Live, read: () => string): HTMLElement => live.text(read, 'faint');

function curios(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    heading(
      'Curios',
      count(live, () => `${state.curios.filter(Boolean).length} of ${FIELDS.length}`),
    ),
    note('Every creature carries something it cannot explain. More of the same earn stars, and every star counts.'),
    live.part(
      () => state.curios.join(),
      () =>
        FIELDS.map(({ monster }, i) => {
          const n = state.curios[i] as number;
          const have = curioStars(n);
          const next = CURIO_STARS[have];
          return tip(el('div', `entry${n ? '' : ' closed'}`, dark(icon(curioSprite(monster.id)), !n), stars(have)), () => [
            el('b', '', n ? monster.curio.name : 'Not found yet'),
            el('small', 'quote', n ? monster.curio.text : `Carried by ${monster.name}s`),
            el(
              'span',
              'good',
              `+${percent(monster.curio.per * Math.max(1, have), 1)} ${STATS[monster.curio.stat].text}${have ? '' : ' with the first star'}`,
            ),
            next ? `${n} found, next star at ${next}` : `${n} found`,
          ]);
        }),
      'entries',
    ),
  ];
}

function trinkets(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    heading(
      'Trinkets',
      count(live, () => `${state.found.length} of ${TRINKET_IDS.length}`),
    ),
    note('Of no use whatsoever. Somebody has to write them down.'),
    live.part(
      () => state.found.length,
      () =>
        TRINKET_IDS.map((id) => {
          const t = TRINKETS[id] as Trinket;
          const known = state.found.includes(id);
          return tip(el('div', 'slot', dark(icon(sprite(`trinket-${id}`)), !known)), () =>
            known
              ? [el('b', '', t.name), el('small', 'quote', t.text)]
              : ['Not found yet', el('small', '', `From ${region(t.from).name} onwards`)],
          );
        }),
      'tiles',
    ),
  ];
}

function elites(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  return [
    heading(
      'Elites',
      count(live, () => `${state.elites.filter(Boolean).length} of ${FIELDS.length}`),
    ),
    note('Now and then one of a kind has made a name for itself. Rare, tough, and never empty-handed.'),
    live.part(
      () => state.elites.join(),
      () =>
        FIELDS.map(({ name, monster, elite }, i) => {
          const n = state.elites[i] as number;
          const [id, piece] = Object.entries(UNIQUES).find(([, u]) => u.from === 'elite' && u.at === i) as [string, Unique];
          const owned = state.uniques.includes(id);
          return el(
            'article',
            `row${n ? '' : ' closed'}`,
            el('div', 'plate big', dark(icon(sprite(`elite-${monster.id}`)), !n)),
            el(
              'div',
              'grow',
              el('b', n ? 'r4' : '', n ? elite.name : 'Somebody with a name'),
              el('small', 'quote', n ? elite.title : `Said to live around ${ui.game.fieldOpen(i) ? name : 'a place you have not seen'}`),
              n ? el('small', '', `${TRAITS[elite.trait]}. Beaten ${times(n)}.`) : null,
              n ? el('small', owned ? 'r4' : '', owned ? `Left you: ${piece.name}` : 'Is still holding on to something') : null,
            ),
          );
        }),
      'stack',
    ),
  ];
}

function legends(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  const from = (u: Unique): string =>
    u.from === 'boss'
      ? region(u.at).dungeon.boss.name
      : u.from === 'region'
        ? `something in ${region(u.at).name}`
        : u.from === 'elite'
          ? `someone around ${field(u.at).name}`
          : 'the ground, where a map ends';
  return [
    heading(
      'Legends',
      count(live, () => `${state.uniques.length} of ${Object.keys(UNIQUES).length}`),
    ),
    note('Things people still talk about. Each does something nothing else can.'),
    live.part(
      () => state.uniques.join(),
      () =>
        Object.entries(UNIQUES).map(([id, u]) => {
          const known = state.uniques.includes(id);
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', dark(icon(itemSprite(u)), !known)),
            el(
              'div',
              'grow',
              el('b', known ? 'r4' : '', known ? u.name : 'Only a rumour'),
              el('small', '', known ? PERKS[u.perk] : `They say ${from(u)} has it`),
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
    heading('Friends'),
    note('Companions choose you, not the other way round. Each brings a little luck.'),
    live.part(
      () => `${state.pets.join()}/${state.pet}`,
      () =>
        Object.entries(PETS).map(([id, pet]) => {
          const known = state.pets.includes(id);
          const walk = el('button', state.pet === id ? 'on' : '', state.pet === id ? 'Stay home' : 'Come along');
          walk.type = 'button';
          walk.addEventListener('click', () => {
            state.pet = state.pet === id ? null : id;
            ui.click();
            live.update();
          });
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', dark(icon(sprite(id)), !known)),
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

/** A corner of a place, cut out around the spot that matters. */
function treasureMap(ui: Ui): HTMLElement {
  const { map } = ui.game.state;
  if (!map) return note('No treasure map at the moment. Foes drop them now and then, elites more often.');
  const [w, h, k] = [126, 88, 2];
  const left = Math.max(0, Math.min(ROOM_W - w, map.x - w / 2));
  const top = Math.max(0, Math.min(ROOM_H - h, map.y - h / 2));
  const cut = el('div', 'treasure', icon('xmark'));
  cut.style.cssText = `width:${w * k}px;height:${h * k}px;background-image:url("${roomUrl(`field-${map.field + 1}`)}");background-size:${ROOM_W * k}px ${ROOM_H * k}px;background-position:-${left * k}px -${top * k}px`;
  const cross = cut.firstElementChild as HTMLElement;
  cross.style.left = `${(map.x - left) * k}px`;
  cross.style.top = `${(map.y - top) * k}px`;
  return paper(
    'mapsheet',
    el('h2', '', 'A Treasure Map'),
    cut,
    el(
      'small',
      '',
      `“Somewhere in ${region(Math.floor(map.field / 3)).name}.” Find the place, go there, and click the spot in the picture.`,
    ),
  );
}

function secrets(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  const gave = { piece: 'A piece of heart', bottle: 'A bottled fairy', cache: 'Somebody’s best things', song: 'A song' } as const;
  const face = { piece: 'piece', bottle: 'bottle', cache: 'satchel', song: 'pipe' } as const;
  const seen = (room: string): boolean => {
    const [kind, n] = room.split('-') as [string, string];
    return kind === 'field'
      ? game.fieldOpen(Number(n) - 1)
      : kind === 'hall'
        ? game.dungeonOpen(Number(n) - 1)
        : game.regionOpen(Number(n) - 1);
  };
  return [
    heading(
      'Secrets',
      count(live, () => `${game.derived.secrets} of ${SECRETS}`),
    ),
    note(`Nobody will tell you where they are, but there are hints. Each one found makes you ${percent(SECRET_WISDOM, 1)} wiser.`),
    live.part(
      () => `${state.map?.x}/${state.map?.y}`,
      () => treasureMap(ui),
    ),
    heading(
      'In the scenery',
      count(live, () => `${state.spots.length} of ${SPOTS.length}`),
    ),
    live.part(
      () => `${state.spots.join()}/${state.treasures.length}/${game.furthest}/${game.derived.bells}`,
      () =>
        SPOTS.filter((s) => seen(s.room)).map((s) => {
          const open = state.spots.includes(s.room);
          const can = state.treasures.includes(s.tool);
          return el(
            'article',
            `row${open ? '' : ' closed'}`,
            el('div', 'plate', icon(open ? face[s.gives] : 'question')),
            el(
              'div',
              'grow',
              el('b', '', roomName(s.room)),
              el('small', '', open ? gave[s.gives] : s.text),
              !open && can ? el('small', 'good', `${ABILITIES[s.tool].opens}`) : null,
            ),
          );
        }),
      'stack',
    ),
    heading(
      'Deeds',
      count(live, () => `${state.deeds.length} of ${DEED_IDS.length}`),
    ),
    live.part(
      () => state.deeds.join(),
      () =>
        DEED_IDS.map((id) => {
          const done = state.deeds.includes(id);
          const { name, riddle, text } = DEEDS[id];
          return el(
            'article',
            `row${done ? '' : ' closed'}`,
            el('div', 'plate', icon(done ? 'star' : 'question')),
            el('div', 'grow', el('b', done ? 'gold-count' : '', done ? name : '?'), el('small', done ? '' : 'quote', done ? text : riddle)),
          );
        }),
      'stack',
    ),
  ];
}

const HEIGHTS = ['', 'low', 'lower', 'middle', 'higher', 'high'];
function songs(ui: Ui, live: Live): HTMLElement[] {
  const { game } = ui;
  const { state } = game;
  return [
    heading(
      'Songs',
      count(live, () => `${state.songs.length} of ${SONG_IDS.length}`),
    ),
    live.part(
      () => (hasPipe(game) ? 1 : 0),
      () =>
        note(
          hasPipe(game)
            ? 'Take out the reed pipe next to your abilities and play five notes. A song you worked out by ear is as good as one you were taught.'
            : 'You own no instrument yet. Bring back the first bell, and somebody will be grateful.',
        ),
    ),
    live.part(
      () => state.songs.join(),
      (inner) =>
        SONG_IDS.map((id) => {
          const known = state.songs.includes(id);
          const song = SONGS[id];
          const notes = el('div', 'notes', ...[...song.notes].map((n) => el('i', `n${n}`, known ? n : '')));
          notes.setAttribute('aria-label', known ? [...song.notes].map((n) => HEIGHTS[Number(n)]).join(', ') : 'Unknown');
          return el(
            'article',
            `row${known ? '' : ' closed'}`,
            el('div', 'plate', dark(icon('pipe'), !known)),
            el(
              'div',
              'grow',
              el('b', '', known ? song.name : id === 'bells' ? 'A song people only half remember' : 'Written on a stone somewhere'),
              el('small', '', known ? song.text : id === 'bells' ? 'Ask around in the village' : 'Look where people work'),
              known
                ? inner.text(() => ((state.rests[id] ?? 0) > 0 ? `Needs a rest: ${span(state.rests[id] ?? 0)}` : 'Ready'), 'faint')
                : null,
            ),
            known ? notes : null,
          );
        }),
      'stack',
    ),
  ];
}

function tally(ui: Ui, live: Live): HTMLElement[] {
  const { state } = ui.game;
  const line = (label: string, read: () => string): HTMLElement => el('div', 'stat', el('span', '', label), live.text(read));
  const { counts } = state;
  return [
    heading('So far'),
    paper(
      'stats single',
      line('Time in Dawdlemere', () => span(state.time)),
      line('Total level', () => String(ui.game.derived.totalLevel)),
      line('Foes seen off', () => short(counts.kills)),
      line('Elites beaten', () => short(counts.elites)),
      line('Guardians beaten', () => short(state.bosses.reduce((a, b) => a + b, 0))),
      line('Weak points struck', () => short(counts.weak)),
      line('Blows blocked', () => short(counts.blocks)),
      line('Bounties paid', () => short(counts.bounties)),
      line('Treasure maps followed', () => short(counts.maps)),
      line('Wisps caught', () => short(counts.wisps)),
      line('Gold, all told', () => short(state.earned)),
      line('Things gathered', () => short(counts.gathered)),
      line('Crops brought in', () => short(counts.harvested)),
      line('Gear forged', () => short(counts.crafted)),
      line('Gear enchanted', () => short(counts.enchanted)),
      line('Meals cooked', () => short(counts.cooked)),
      line('Potions drunk', () => short(counts.drunk)),
      line('Festivals', () => short(counts.festivals)),
      line('Times fallen over', () => short(counts.deaths)),
    ),
    note('Nobody is counting. Except this page.'),
  ];
}

export const journalPanel: PanelBuilder = (ui, live) =>
  pages(ui, live, 'journal', {
    Secrets: ['question', (l) => secrets(ui, l)],
    Elites: ['crown', (l) => elites(ui, l)],
    Legends: ['gem', (l) => legends(ui, l)],
    Trinkets: ['trinket-button', (l) => trinkets(ui, l)],
    Curios: ['star', (l) => curios(ui, l)],
    Songs: ['pipe', (l) => songs(ui, l)],
    Friends: ['paw', (l) => friends(ui, l)],
    Tally: ['book', (l) => tally(ui, l)],
  });

import { percent, short, span } from '../core/format.ts';
import { ABILITIES } from '../game/content/abilities.ts';
import { type Item, KIND, PERKS, RARITIES, STAT_IDS, STATS, UNIQUES } from '../game/content/items.ts';
import { METAL_NAMES, materialName } from '../game/content/materials.ts';
import { PETS } from '../game/content/pets.ts';
import { QUESTS, type Reward } from '../game/content/quests.ts';
import { SKILLS } from '../game/content/skills.ts';
import { FIELDS, type Field, REGIONS, type Region } from '../game/content/world.ts';
import { itemGuard, itemPower } from '../game/derive.ts';
import type { GameEvent } from '../game/events.ts';
import type { Task } from '../game/state.ts';
import type { SpriteName } from '../scene/atlas.ts';
import { abilitySprite, curioSprite, itemSprite, itemTier, sprite } from '../scene/look.ts';

export const region = (i: number): Region => REGIONS[i] as Region;
export const field = (i: number): Field => FIELDS[i] as Field;

export function itemName(item: Item): string {
  if (item.unique) return UNIQUES[item.unique]?.name ?? '';
  const [first, second] = STAT_IDS.filter((id) => item.stats[id]).sort(
    (a, b) => (item.stats[b] as number) / STATS[b].roll - (item.stats[a] as number) / STATS[a].roll,
  );
  const base = `${METAL_NAMES[itemTier(item.level) - 1]} ${KIND[item.kind].name}`;
  return `${first ? `${STATS[first].prefix} ` : ''}${base}${second ? ` ${STATS[second].suffix}` : ''}`;
}

/** The lines of an item card, most important first. */
export function itemLines(item: Item): { text: string; kind: 'base' | 'stat' | 'perk' | 'quote' }[] {
  const { slot, swing } = KIND[item.kind];
  const lines: ReturnType<typeof itemLines> = [];
  if (slot === 'weapon') lines.push({ text: `${short(itemPower(item), 1)} damage, one blow every ${swing}s`, kind: 'base' });
  else if (itemGuard(item)) lines.push({ text: `${short(itemGuard(item), 1)} guard`, kind: 'base' });
  for (const id of STAT_IDS)
    if (item.stats[id]) lines.push({ text: `+${percent(item.stats[id] as number, 1)} ${STATS[id].text}`, kind: 'stat' });
  if (item.unique) {
    const unique = UNIQUES[item.unique];
    if (unique) lines.push({ text: PERKS[unique.perk], kind: 'perk' }, { text: unique.text, kind: 'quote' });
  }
  return lines;
}

export const rarityOf = (item: Item): string => `${RARITIES[item.rarity]} ${KIND[item.kind].name.toLowerCase()}, level ${item.level}`;

export function rewardWords({ gold, materials, gear, bottle }: Reward): string {
  const parts = gold ? [`${short(gold)} gold`] : [];
  for (const [id, n] of Object.entries(materials ?? {})) parts.push(`${n} ${materialName(id)}`);
  if (gear) parts.push('a piece of gear');
  if (bottle) parts.push('a bottled fairy');
  return parts.join(', ');
}

export function taskWords(task: Task): { title: string; icon: SpriteName } {
  if (task.kind === 'field') return { title: field(task.field).name, icon: 'skill-sword' };
  if (task.kind === 'dungeon') return { title: region(task.region).dungeon.name, icon: 'key' };
  if (task.kind === 'forge')
    return { title: `Forging: ${METAL_NAMES[task.tier]} ${KIND[task.item].name}`, icon: sprite(`${task.item}-${task.tier + 1}`) };
  const makes = { wood: 'log', mine: 'ore', fish: 'fish', smelt: 'bar', cook: 'meal' }[task.job];
  const verb = { wood: 'Felling', mine: 'Mining', fish: 'Fishing for', smelt: 'Smelting', cook: 'Cooking' }[task.job];
  const id = `${makes}-${task.tier + 1}`;
  return { title: `${verb} ${materialName(id).toLowerCase()}${makes === 'bar' ? 's' : ''}`, icon: sprite(id) };
}

export interface Line {
  readonly text: string;
  readonly icon?: SpriteName;
  /** Colour of the line: a rarity, or a mood. */
  readonly tone?: 'r0' | 'r1' | 'r2' | 'r3' | 'r4' | 'good' | 'bad' | 'gold';
}
export interface Banner {
  readonly title: string;
  readonly text: string;
  readonly icon: SpriteName;
  /** Worth a sound even when the window is in the background. */
  readonly grand?: boolean;
}

/** Puts an event into words: a line for the log, a banner for the great moments, both, or neither. */
export function tell(e: GameEvent): { line?: Line; banner?: Banner } {
  switch (e.type) {
    case 'item': {
      const line: Line = {
        text: e.melted ? `Melted down: ${itemName(e.item)}` : itemName(e.item),
        icon: itemSprite(e.item),
        tone: `r${e.item.rarity}`,
      };
      if (e.item.unique && !e.melted)
        return {
          line,
          banner: { title: itemName(e.item), text: UNIQUES[e.item.unique]?.text ?? '', icon: itemSprite(e.item), grand: true },
        };
      return { line };
    }
    case 'made':
      return { line: { text: materialName(e.id), icon: sprite(e.id) } };
    case 'burnt':
      return { line: { text: `You burn the ${materialName(e.id).toLowerCase()}.`, tone: 'bad' } };
    case 'level':
      return {
        line: { text: `${SKILLS[e.skill].name} is now level ${e.level}.`, icon: sprite(SKILLS[e.skill].icon), tone: 'good' },
        banner: {
          title: `${SKILLS[e.skill].name} ${e.level}`,
          text: e.level === 99 ? 'There is nothing left to teach you.' : SKILLS[e.skill].gives,
          icon: sprite(SKILLS[e.skill].icon),
        },
      };
    case 'opened':
      return {
        line: { text: `The way to ${field(e.field).name} is open.`, icon: 'map', tone: 'good' },
        banner: { title: field(e.field).name, text: 'A new place on the map', icon: 'map' },
      };
    case 'key': {
      const { key, name } = region(e.region).dungeon;
      return {
        line: { text: `You find the ${key}.`, icon: 'key', tone: 'gold' },
        banner: { title: key, text: `It opens ${name}`, icon: 'key', grand: true },
      };
    }
    case 'treasure': {
      const a = ABILITIES[e.id];
      return {
        line: { text: `You found the ${a.name}!`, icon: abilitySprite(e.id), tone: 'r4' },
        banner: { title: a.name, text: a.opens ?? a.text, icon: abilitySprite(e.id), grand: true },
      };
    }
    case 'region': {
      const { boss } = region(e.region).dungeon;
      const next = REGIONS[e.region + 1];
      return {
        line: { text: `The ${boss.bell} rings again. The village earns half as much more.`, icon: 'bell', tone: 'gold' },
        banner: {
          title: `The ${boss.bell}`,
          text: next ? `A new heart, and the road to ${next.name}` : 'All five bells are ringing. Take your time.',
          icon: 'bell',
          grand: true,
        },
      };
    }
    case 'curio': {
      const { curio, id } = field(e.field).monster;
      return {
        line: {
          text: e.more ? `${curio.name}: ${e.stars} star${e.stars > 1 ? 's' : ''}` : `Another ${curio.name}`,
          icon: curioSprite(id),
          tone: e.more ? 'r3' : 'r1',
        },
        ...(e.more
          ? { banner: { title: curio.name, text: e.stars > 1 ? `Now ${e.stars} stars` : curio.text, icon: curioSprite(id) } }
          : {}),
      };
    }
    case 'pet': {
      const pet = PETS[e.id];
      return pet
        ? {
            line: { text: `${pet.name} would like to come along.`, icon: 'paw', tone: 'r4' },
            banner: { title: pet.name, text: pet.text, icon: 'paw', grand: true },
          }
        : {};
    }
    case 'secret':
      return e.gives === 'bottle'
        ? {
            line: { text: 'A bottle, with someone in it.', icon: 'bottle', tone: 'good' },
            banner: { title: 'A Bottled Fairy', text: 'She helps when you fall', icon: 'bottle', grand: true },
          }
        : e.gives === 'cache'
          ? { line: { text: 'Someone hid their best things here.', icon: 'question', tone: 'good' } }
          : {};
    case 'heartpiece':
      return {
        line: { text: `A heart piece, ${((e.pieces - 1) % 4) + 1} of 4.`, icon: 'piece', tone: 'r4' },
        banner: {
          title: 'Heart Piece',
          text: e.pieces % 4 ? `${e.pieces % 4} of 4` : 'Four make a whole. You feel braver.',
          icon: e.pieces % 4 ? 'piece' : 'skill-vigor',
          grand: true,
        },
      };
    case 'caught': {
      const gifts = {
        purse: `The wisp leaves ${short(e.gold)} gold.`,
        hurry: 'Tailwind: everything goes twice as fast for 45s.',
        fortune: 'Market day: the village earns seven times as much for 50s.',
        bounty: 'Clear head: double experience and gold from foes for 90s.',
        fairy: 'It fits neatly into your empty bottle.',
      };
      return { line: { text: gifts[e.gift], icon: 'star', tone: 'gold' } };
    }
    case 'bounty':
      return {
        line: { text: `Bounty paid: ${short(e.gold)} gold for the ${field(e.field).monster.name}s.`, icon: 'scroll', tone: 'gold' },
        banner: { title: 'Bounty Paid', text: `${short(e.gold)} gold`, icon: 'scroll' },
      };
    case 'quest': {
      const quest = QUESTS[e.at];
      return quest ? { line: { text: `${quest.title}: ${rewardWords(quest.reward)}.`, icon: 'scroll', tone: 'gold' } } : {};
    }
    case 'festival':
      return {
        line: { text: `${e.lanterns} lanterns drift out over the mere.`, icon: 'lantern', tone: 'gold' },
        banner: { title: 'Lantern Festival', text: `${e.lanterns} new lanterns on the water`, icon: 'lantern', grand: true },
      };
    case 'down':
      return { line: { text: 'You fall over. Someone carries you to the shade.', tone: 'bad' } };
    case 'ranout':
      return {
        line: { text: `You are out of ${e.what.toLowerCase()}. Back outside.`, tone: 'bad' },
        banner: { title: 'All Used Up', text: `No more ${e.what.toLowerCase()}`, icon: 'satchel' },
      };
    default:
      return {};
  }
}

export { percent, short, span };

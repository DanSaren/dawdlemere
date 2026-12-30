import { percent, short, span } from '../core/format.ts';
import { TREASURE } from '../game/content/abilities.ts';
import { BAG_ROOM, BAGS } from '../game/content/bags.ts';
import { ENCHANTS, ROMAN } from '../game/content/enchants.ts';
import { type Item, KIND, PERKS, RARITIES, STAT_IDS, STATS, UNIQUES } from '../game/content/items.ts';
import { JOBS, METAL_NAMES, materialId, materialName, TOOLS } from '../game/content/materials.ts';
import { PETS } from '../game/content/pets.ts';
import { QUESTS, type Reward } from '../game/content/quests.ts';
import { DEEDS, SONGS } from '../game/content/secrets.ts';
import { SKILLS, type SkillId } from '../game/content/skills.ts';
import { CASTS, EFFECTS, SPELLS, spellName } from '../game/content/spells.ts';
import { TALENTS, type TalentId } from '../game/content/talents.ts';
import { TIER_LEVEL } from '../game/content/tiers.ts';
import { TRINKETS } from '../game/content/trinkets.ts';
import { BUILDINGS } from '../game/content/village.ts';
import { FIELDS, type Field, REGIONS, type Region } from '../game/content/world.ts';
import { itemGuard, itemPower } from '../game/derive.ts';
import type { GameEvent } from '../game/events.ts';
import type { Task } from '../game/state.ts';
import type { SpriteName } from '../scene/atlas.ts';
import { abilitySprite, curioSprite, itemSprite, sprite, toolSprite } from '../scene/look.ts';
import { milestones } from './milestones.ts';

export const region = (i: number): Region => REGIONS[i] as Region;
export const field = (i: number): Field => FIELDS[i] as Field;
/** What a room of the picture is called. */
export function roomName(room: string): string {
  const [kind, n] = room.split('-') as [string, string];
  const i = Number(n) - 1;
  return kind === 'field' ? field(i).name : kind === 'hall' ? region(i).dungeon.name : `Working ground, ${region(i).name}`;
}
export const needWords = ({ skill, level }: { skill: SkillId; level: number }): string => `Needs ${SKILLS[skill].name} ${level}`;

export function itemName(item: Item): string {
  if (item.unique) return UNIQUES[item.unique]?.name ?? '';
  const [first, second] = STAT_IDS.filter((id) => item.stats[id]).sort(
    (a, b) => (item.stats[b] as number) / STATS[b].roll - (item.stats[a] as number) / STATS[a].roll,
  );
  const base = `${METAL_NAMES[item.tier]} ${KIND[item.kind].name}`;
  return `${first ? `${STATS[first].prefix} ` : ''}${base}${second ? ` ${STATS[second].suffix}` : ''}`;
}

/** The lines of an item card, most important first. */
export function itemLines(item: Item): { text: string; kind: 'base' | 'stat' | 'enchant' | 'perk' | 'quote' }[] {
  const { slot, swing, trait, innate, metal } = KIND[item.kind];
  const lines: ReturnType<typeof itemLines> = [];
  if (slot === 'weapon')
    lines.push({
      text: `${short(itemPower(item), 1)} damage, one ${item.kind === 'staff' ? 'spell' : 'blow'} every ${swing}s`,
      kind: 'base',
    });
  else if (itemGuard(item)) lines.push({ text: `${short(itemGuard(item), 1)} guard`, kind: 'base' });
  const small = innate
    ? STAT_IDS.filter((id) => innate[id]).map(
        (id) => `${(innate[id] as number) > 0 ? '+' : ''}${percent(innate[id] as number)} ${STATS[id].text}`,
      )
    : [];
  if (trait || small.length) lines.push({ text: [trait, ...small].filter(Boolean).join(', '), kind: 'base' });
  if (item.kind === 'staff') {
    const { name, does } = SPELLS[item.tier] as (typeof SPELLS)[number];
    lines.push({
      text: `Best spell: ${name}. ${EFFECTS[does]}. ${CASTS} casts to a ${materialName(materialId('rune', item.tier)).toLowerCase()}`,
      kind: 'base',
    });
  }
  if (metal) lines.push({ text: `Metal: −${percent(metal)} magic damage`, kind: 'base' });
  for (const id of STAT_IDS)
    if (item.stats[id]) lines.push({ text: `+${percent(item.stats[id] as number, 1)} ${STATS[id].text}`, kind: 'stat' });
  if (item.enchant) {
    const { name, per, text } = ENCHANTS[item.enchant.id];
    lines.push({ text: `${name} ${ROMAN[item.enchant.rank]}: ${percent(per * item.enchant.rank, 1)} ${text}`, kind: 'enchant' });
  }
  if (item.unique) {
    const unique = UNIQUES[item.unique];
    if (unique) lines.push({ text: PERKS[unique.perk], kind: 'perk' }, { text: unique.text, kind: 'quote' });
  }
  return lines;
}

export const rarityOf = (item: Item): string => `${RARITIES[item.rarity]} ${KIND[item.kind].name.toLowerCase()}`;

export function rewardWords({ gold, materials, gear, bottle }: Reward): string {
  const parts = gold ? [`${short(gold)} gold`] : [];
  for (const [id, n] of Object.entries(materials ?? {})) parts.push(`${n} ${materialName(id, n).toLowerCase()}`);
  if (gear !== undefined) parts.push('a piece of gear');
  if (bottle) parts.push('a bottled fairy');
  return parts.join(', ');
}

export function taskWords(task: Task): { title: string; icon: SpriteName } {
  if (task.kind === 'field') return { title: field(task.field).name, icon: 'skill-sword' };
  if (task.kind === 'dungeon') return { title: region(task.region).dungeon.name, icon: 'key' };
  if (task.kind === 'forge')
    return { title: `Forging: ${METAL_NAMES[task.tier]} ${KIND[task.item].name}`, icon: sprite(`${task.item}-${task.tier + 1}`) };
  if (task.job === 'tend') return { title: 'Tending the field', icon: 'skill-farm' };
  const verb = {
    wood: 'Felling',
    mine: 'Mining',
    fish: 'Fishing for',
    rune: 'Drawing',
    smelt: 'Smelting',
    cook: 'Cooking',
    brew: 'Brewing',
  }[task.job];
  const id = materialId(JOBS[task.job].makes, task.tier);
  return { title: `${verb} ${materialName(id, 2).toLowerCase()}`, icon: sprite(id) };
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

/** What a new level lets one work with or wear. */
function opensAt(skill: SkillId, level: number): string | null {
  const tier = (TIER_LEVEL as readonly number[]).indexOf(level);
  if (tier < 1) return null;
  if (skill === 'attack') return `You can wield ${METAL_NAMES[tier]?.toLowerCase()} weapons`;
  if (skill === 'defence') return `You can wear ${METAL_NAMES[tier]?.toLowerCase()} armour`;
  const job = (Object.keys(JOBS) as (keyof typeof JOBS)[]).find((j) => JOBS[j].skill === skill);
  return job ? `${materialName(materialId(JOBS[job].makes, tier), 2)} are no longer beyond you` : null;
}

/** What is said when something learned pays off. The rest does its work quietly. */
const BOONS: Partial<Record<TalentId, (gold: number) => string>> = {
  nest: () => 'A nest comes down. Nobody is home, but something shines.',
  oldgrowth: () => 'A giant of a tree, and all of it comes down.',
  glitter: (gold) => `Gold in the rock! Worth ${short(gold)}.`,
  geode: () => 'A hollow stone, full of runes.',
  vein: () => 'You have struck a vein! Everything goes twice as fast.',
  sunken: () => 'That is not a fish. That is a chest.',
  nottoday: () => 'Not today.',
  fairyfriend: () => 'The fairy looks at the bottle, looks at you, and stays.',
  wherewasi: () => 'Now, where were you? Right here.',
  cousin: () => 'Somebody heard that, and is on the way.',
};

/** Puts an event into words: a line for the log, a banner for the great moments, both, or neither. */
export function tell(e: GameEvent): { line?: Line; banner?: Banner } {
  switch (e.type) {
    case 'item': {
      const line: Line = {
        text: e.melted ? `Salvaged: ${itemName(e.item)}` : itemName(e.item),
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
    case 'level': {
      const learnt = milestones(e.skill).filter((m) => m.level === e.level);
      const opens = [...learnt.map((m) => `${m.name}: ${m.text}`), opensAt(e.skill, e.level)].filter((x) => x !== null).join('. ');
      const face = learnt.at(-1)?.icon ?? sprite(SKILLS[e.skill].icon);
      return {
        line: {
          text: `${SKILLS[e.skill].name} is now level ${e.level}.${opens ? ` ${opens}.` : ''}`,
          icon: face,
          tone: learnt.length ? 'gold' : 'good',
        },
        // Most levels are a line in the log; those that open something are an occasion.
        ...(opens || e.level <= 3
          ? {
              banner: {
                // Something learned for good is worth more than its number.
                title: learnt.length ? learnt.map((m) => m.name).join(', ') : `${SKILLS[e.skill].name} ${e.level}`,
                text: learnt.length
                  ? `${SKILLS[e.skill].name} ${e.level}. ${learnt.map((m) => m.text).join('. ')}`
                  : opens || SKILLS[e.skill].gives,
                icon: face,
                grand: opens !== '',
              },
            }
          : {}),
      };
    }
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
    case 'boon': {
      const said = BOONS[e.id];
      return said ? { line: { text: said(e.gold), icon: sprite(TALENTS[e.id].icon), tone: 'gold' } } : {};
    }
    case 'bag': {
      const { name, text } = BAGS[e.id];
      const face = sprite(`bag-${e.id}`);
      return {
        line: { text: `${name}! Room for ${BAG_ROOM} more pieces. ${text}`, icon: face, tone: 'r4' },
        banner: { title: name, text: `Room for ${BAG_ROOM} more pieces of gear`, icon: face, grand: true },
      };
    }
    case 'treasure': {
      const a = TREASURE[e.id];
      return {
        line: { text: `You found the ${a.name}!`, icon: abilitySprite(e.id), tone: 'r4' },
        banner: { title: a.name, text: a.opens ?? a.text, icon: abilitySprite(e.id), grand: true },
      };
    }
    case 'region': {
      const { boss } = region(e.region).dungeon;
      const next = REGIONS[e.region + 1];
      return {
        line: { text: `The ${boss.bell} rings again. The village can grow again.`, icon: 'bell', tone: 'gold' },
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
    case 'spot':
      return e.gives === 'bottle'
        ? {
            line: { text: 'A bottle, with someone in it.', icon: 'bottle', tone: 'good' },
            banner: { title: 'A Bottled Fairy', text: 'She helps when you fall', icon: 'bottle', grand: true },
          }
        : e.gives === 'cache'
          ? { line: { text: 'Someone hid their best things here.', icon: 'question', tone: 'good' } }
          : {};
    case 'song': {
      const { name, text, notes } = SONGS[e.id];
      return e.learnt
        ? {
            line: { text: `You learn ${name}: ${[...notes].join(' ')}.`, icon: 'pipe', tone: 'r4' },
            banner: { title: name, text, icon: 'pipe', grand: true },
          }
        : { line: { text: `${name}. ${text}.`, icon: 'pipe', tone: 'gold' } };
    }
    case 'deed': {
      const { name, text } = DEEDS[e.id];
      return {
        line: { text: `Secret deed, ${name}. ${text}`, icon: 'star', tone: 'r4' },
        banner: { title: name, text, icon: 'star', grand: true },
      };
    }
    case 'map':
      return {
        line: { text: 'A treasure map! It is in your journal, under Secrets.', icon: 'map', tone: 'r3' },
        banner: { title: 'A Treasure Map', text: `Somewhere in ${region(Math.floor(e.field / 3)).name}`, icon: 'map', grand: true },
      };
    case 'dug':
      return {
        line: { text: 'X marked the spot after all.', icon: 'xmark', tone: 'r4' },
        banner: { title: 'Buried Treasure', text: 'Somebody will be furious', icon: 'xmark', grand: true },
      };
    case 'trinket': {
      const t = TRINKETS[e.id];
      return t
        ? { line: { text: e.first ? `${t.name}. ${t.text}` : t.name, icon: sprite(`trinket-${e.id}`), tone: e.first ? 'r2' : 'r0' } }
        : {};
    }
    case 'met': {
      if (!e.elite) return {};
      const { elite, monster } = field(e.field);
      return {
        line: { text: `${elite.name} is here!`, icon: 'crown', tone: 'r4' },
        banner: { title: elite.name, text: elite.title, icon: sprite(`elite-${monster.id}`), grand: true },
      };
    }
    case 'slain':
      return e.elite
        ? { line: { text: `${field(e.field).elite.name} has had enough. ${short(e.gold)} gold.`, icon: 'crown', tone: 'gold' } }
        : {};
    case 'shrugged':
      return { line: { text: 'You fall over, think better of it, and stand up.', tone: 'good' } };
    case 'harvest':
      return {
        line: {
          text: e.giant ? `A giant! ${materialName(materialId('crop', e.tier))}` : materialName(materialId('crop', e.tier)),
          icon: sprite(materialId('crop', e.tier)),
          ...(e.giant ? { tone: 'r4' as const } : {}),
        },
      };
    case 'built': {
      const b = BUILDINGS.find((x) => x.id === e.id);
      const part = e.level % 10 === 0 ? b?.parts[e.level / 10 - 1] : undefined;
      return b
        ? {
            line: { text: e.level === 1 ? `${b.name}: built.` : `${b.name} is now level ${e.level}.`, icon: 'house', tone: 'good' },
            ...(e.level === 1 || part
              ? { banner: { title: part ?? b.name, text: part ? `${b.name}, level ${e.level}` : b.text, icon: sprite(b.id) } }
              : {}),
          }
        : {};
    }
    case 'tool':
      return {
        line: { text: `${METAL_NAMES[e.tier]} ${TOOLS[e.id].name}. ${TOOLS[e.id].text}.`, icon: toolSprite(e.id, e.tier), tone: 'good' },
        banner: { title: `${METAL_NAMES[e.tier]} ${TOOLS[e.id].name}`, text: TOOLS[e.id].text, icon: toolSprite(e.id, e.tier) },
      };
    case 'enchanted':
      return {
        line: {
          text: `${ENCHANTS[e.id].name} ${ROMAN[e.rank]} settles into your ${KIND[e.item.kind].name.toLowerCase()}.`,
          icon: sprite(ENCHANTS[e.id].icon),
          tone: 'r3',
        },
      };
    case 'drunk':
      return {
        line: { text: `You drink some ${materialName(materialId('potion', e.tier))}.`, icon: sprite(materialId('potion', e.tier)) },
      };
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
        hurry: 'Tailwind: everything goes much faster for a while.',
        fortune: 'Market day: the village earns three times as much for a while.',
        bounty: 'Clear head: double experience and gold from foes for a while.',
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
      return {
        line: {
          text: e.elite
            ? 'You fall over. The one with the name wanders off, whistling.'
            : 'You fall over. Someone carries you to the shade.',
          tone: 'bad',
        },
      };
    case 'spent':
      return {
        line: {
          text: `You are out of ${materialName(materialId('rune', e.spell), 2).toLowerCase()}. ${spellName(e.next)} will have to do.`,
          tone: 'bad',
        },
      };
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

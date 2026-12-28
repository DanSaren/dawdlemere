import type { AbilityId } from './content/abilities.ts';
import type { Item } from './content/items.ts';
import type { SkillId } from './content/skills.ts';

/** Everything the game tells the outside world. Pictures, sounds and the message log all live off these. */
export type GameEvent =
  | { type: 'swing' }
  | { type: 'hit'; amount: number; lucky: boolean; by: 'blow' | 'click' | 'burn' | 'thorns' | AbilityId }
  | { type: 'hurt'; amount: number; heavy: boolean }
  | { type: 'heal'; amount: number; by: 'meal' | 'heart' | 'fairy' | 'blow' }
  | { type: 'ability'; id: AbilityId; byHand: boolean }
  | { type: 'weak'; id: AbilityId }
  | { type: 'blocked'; heavy: boolean }
  | { type: 'windup' }
  | { type: 'met'; boss: boolean }
  | { type: 'slain'; field: number; boss: boolean; gold: number }
  | { type: 'down' }
  | { type: 'item'; item: Item; from: 'foe' | 'chest' | 'forge' | 'secret' | 'bounty'; melted: boolean }
  | { type: 'made'; id: string; count: number; skill: SkillId }
  | { type: 'burnt'; id: string }
  | { type: 'work' }
  | { type: 'level'; skill: SkillId; level: number }
  | { type: 'opened'; field: number }
  | { type: 'key'; region: number }
  | { type: 'region'; region: number }
  | { type: 'treasure'; id: AbilityId }
  | { type: 'chest'; region: number }
  | { type: 'curio'; field: number; stars: number; more: boolean }
  | { type: 'pet'; id: string }
  | { type: 'secret'; field: number; gives: string }
  | { type: 'heartpiece'; pieces: number }
  | { type: 'wisp'; shown: boolean }
  | { type: 'caught'; gift: 'purse' | 'hurry' | 'fortune' | 'bounty' | 'fairy'; gold: number }
  | { type: 'cut'; gold: number }
  | { type: 'bounty'; field: number; gold: number }
  | { type: 'quest'; at: number }
  | { type: 'festival'; lanterns: number }
  | { type: 'task' }
  | { type: 'ranout'; what: string };

export type Listener = (event: GameEvent) => void;

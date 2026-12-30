import type { Surface } from '../surface.ts';
import { arts } from './arts.ts';
import { bosses, pets } from './bosses.ts';
import { clutter, footing, inHand } from './clutter.ts';
import { elites } from './elites.ts';
import { glyphs } from './glyphs.ts';
import { goods } from './goods.ts';
import { hero } from './hero.ts';
import { items } from './items.ts';
import { bags, knacks } from './knacks.ts';
import { mapsigns } from './mapsigns.ts';
import { monsters } from './monsters.ts';
import { props, signs } from './props.ts';
import { newSigns } from './signs.ts';
import { spells } from './spells.ts';
import { village } from './village.ts';

export const sprites: Record<string, Surface | Surface[]> = {
  ...hero,
  ...monsters,
  ...elites,
  ...bosses,
  ...pets,
  ...items,
  ...goods,
  ...village,
  ...props,
  ...signs,
  ...newSigns,
  ...glyphs,
  ...inHand,
  ...spells,
  ...arts,
  ...knacks,
  ...bags,
  ...mapsigns,
  ...footing,
  ...Object.fromEntries(Object.entries(clutter).map(([name, s]) => [`prop-${name}`, s])),
};

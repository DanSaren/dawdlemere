import type { Surface } from '../surface.ts';
import { bosses, pets } from './bosses.ts';
import { glyphs } from './glyphs.ts';
import { hero } from './hero.ts';
import { items } from './items.ts';
import { monsters } from './monsters.ts';
import { props, signs } from './props.ts';
import { village } from './village.ts';

export const sprites: Record<string, Surface | Surface[]> = {
  ...hero,
  ...monsters,
  ...bosses,
  ...pets,
  ...items,
  ...village,
  ...props,
  ...signs,
  ...glyphs,
};

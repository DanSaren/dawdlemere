import { type Surface, trim } from '../surface.ts';
import { dressed } from './outfit.ts';
import { POSES } from './poses.ts';

const standing = POSES['hero-down']?.moments[0];
if (!standing) throw new Error('The hero has to stand somewhere');
/** The hero as a sign, on the map and on the icon. In the game they are put together from what they wear. */
export const hero: Record<string, Surface> = { 'hero-down': portrait() };
function portrait(): Surface {
  const s = trim(dressed('down', standing as NonNullable<typeof standing>));
  s.again = (k) => trim(dressed('down', standing as NonNullable<typeof standing>, {}, 'back', k));
  return s;
}

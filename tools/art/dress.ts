/** Shows the hero in some gear, one outfit to a row: node tools/art/dress.ts out.png zoom pose[:frame,…] body@tier/head/hands/feet/cloak/shield/amulet … */
import { writeFileSync } from 'node:fs';
import { METALS } from './palette.ts';
import { encodePng } from './png.ts';
import { dressed, HIGH, type Wear, WIDE } from './sprites/outfit.ts';
import { POSES } from './sprites/poses.ts';
import { FINE, Surface } from './surface.ts';

const [out = 'dress.png', zoom = '3', poses = 'hero-down:0', ...outfits] = process.argv.slice(2);
const k = Number(zoom);
const shots = poses.split('+').flatMap((p) => {
  const [name = '', which] = p.split(':');
  const pose = POSES[name];
  if (!pose) throw new Error(`No pose "${name}"`);
  return (which ? which.split(',').map(Number) : pose.moments.map((_, i) => i)).map((i) => ({
    pose,
    m: pose.moments[i] as (typeof pose.moments)[number],
  }));
});
const [w, h] = [WIDE * FINE * k, HIGH * FINE * k];
const sheet = new Surface(shots.length * w, outfits.length * h, 1).dots(() => 0x6fa552ff);
outfits.forEach((outfit, row) => {
  // plate@2/helm@4 — kind and tier; without a tier it stays as it was painted.
  const slots = ['body', 'head', 'hands', 'feet', 'cloak', 'shield', 'amulet'];
  const worn = outfit.split('/').map((part, i) => [slots[i] as string, ...part.split('@')] as const);
  const wear = Object.fromEntries(worn.filter(([, kind]) => kind)) as Wear;
  const dyes = Object.fromEntries(worn.map(([slot, , tier]) => [slot, tier === undefined ? undefined : METALS[Number(tier)]]));
  shots.forEach(({ pose, m }, col) => {
    const s = dressed(pose.side, m, wear, pose.shield, FINE, dyes);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = s.at(Math.floor(x / k), Math.floor(y / k));
        if (c & 255) sheet.dot(col * w + x, row * h + y, c);
      }
  });
});
writeFileSync(out, encodePng(sheet.pw, sheet.ph, sheet.data));

/** Retakes the pictures in the README from the built game: npm run build && npm run pictures */
import { mkdirSync } from 'node:fs';
import { launch, serve, sleep } from '../e2e/harness.ts';
import { traveller } from '../e2e/states.ts';
import type { Game } from '../src/game/game.ts';

declare const game: Game;
/** Somebody who has put the sword away. */
const caster = traveller(3, 58);
for (const [slot, kind] of [
  ['weapon', 'staff'],
  ['body', 'robe'],
  ['head', 'hat'],
] as const)
  caster.gear[slot] = { id: 9000 + slot.length, kind, tier: 5, rarity: 2, stats: {} };
delete caster.gear.shield;
caster.bank['rune-6'] = 240;
for (const id of ['quick', 'strong', 'finale', 'bomb', 'bow'] as const) caster.auto[id] = false;
const PICTURES = [
  { name: 'road', save: traveller(2, 40), tab: 'Map', task: { kind: 'field', field: 4 }, step: 0, wait: 2600, size: [1180, 820] },
  {
    name: 'guardian',
    save: traveller(1, 27),
    tab: 'Inventory',
    task: { kind: 'dungeon', region: 1 },
    step: 8,
    wait: 4600,
    size: [1180, 820],
  },
  { name: 'village', save: traveller(3, 58), tab: 'Village', task: { kind: 'field', field: 9 }, step: 0, wait: 6000, size: [1180, 820] },
  {
    name: 'skills',
    save: traveller(2, 42),
    tab: 'Skills',
    task: { kind: 'job', job: 'fish', tier: 4 },
    step: 0,
    wait: 4600,
    size: [1180, 820],
  },
  {
    name: 'magic',
    save: caster,
    tab: 'Skills',
    skill: 'Magic',
    task: { kind: 'field', field: 11 },
    step: 0,
    wait: 4700,
    size: [1180, 820],
  },
  { name: 'elite', save: traveller(2, 40), tab: 'Journal', task: { kind: 'field', field: 5 }, step: -1, wait: 4200, size: [1180, 820] },
  { name: 'mini', save: traveller(4, 78), tab: '', task: { kind: 'field', field: 12 }, step: 0, wait: 2600, size: [488, 446] },
] as const;

mkdirSync('docs', { recursive: true });
const site = await serve();
const take = async (some: readonly (typeof PICTURES)[number][]): Promise<void> => {
  const browser = await launch();
  const page = await browser.newPage();
  for (const p of some) {
    await page.setViewport({ width: p.size[0], height: p.size[1] });
    await page.goto(`${site.url}play/icon.svg`);
    await page.evaluate((save) => {
      localStorage.clear();
      localStorage.setItem('dawdlemere-save-2', save);
    }, JSON.stringify(p.save));
    await page.goto(`${site.url}play/?test`);
    await page.waitForSelector('.stage');
    await page.evaluate(
      (task, step) => {
        // A step of -1 asks for an elite.
        game.state.lured = step < 0;
        game.setTask(task);
        game.state.act.step = Math.max(0, step);
      },
      p.task,
      p.step,
    );
    await page.click(p.tab ? `.tabs [aria-label="${p.tab}"]` : '.mini-button');
    if ('skill' in p) await page.click(`.skill[aria-label="${p.skill}"]`);
    await page.mouse.move(2, 2);
    await sleep(p.wait);
    await page.screenshot({ path: `docs/${p.name}.png` });
  }
  await browser.close();
};
await Promise.all([take(PICTURES.filter((_, i) => i % 2 === 0)), take(PICTURES.filter((_, i) => i % 2 === 1))]);
site.close();

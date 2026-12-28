/** Retakes the pictures in the README from the built game: npm run build && npm run pictures */
import { mkdirSync } from 'node:fs';
import { launch, serve, sleep } from '../e2e/harness.ts';
import { traveller } from '../e2e/states.ts';
import type { Game } from '../src/game/game.ts';

declare const game: Game;
const PICTURES = [
  { name: 'road', save: traveller(1, 34), tab: 'World', task: { kind: 'field', field: 4 }, step: 0, wait: 2600, size: [1180, 820] },
  { name: 'guardian', save: traveller(1, 34), tab: 'Hero', task: { kind: 'dungeon', region: 1 }, step: 8, wait: 4600, size: [1180, 820] },
  { name: 'village', save: traveller(3, 62), tab: 'Village', task: { kind: 'field', field: 9 }, step: 0, wait: 6000, size: [1180, 820] },
  {
    name: 'work',
    save: traveller(2, 48),
    tab: 'Work',
    task: { kind: 'job', job: 'fish', tier: 1 },
    step: 0,
    wait: 4600,
    size: [1180, 820],
  },
  { name: 'mini', save: traveller(4, 80), tab: '', task: { kind: 'field', field: 12 }, step: 0, wait: 2600, size: [488, 446] },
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
      localStorage.setItem('dawdlemere-save', save);
    }, JSON.stringify(p.save));
    await page.goto(`${site.url}play/?test`);
    await page.waitForSelector('.stage');
    await page.evaluate(
      (task, step) => {
        game.setTask(task);
        game.state.act.step = step;
      },
      p.task,
      p.step,
    );
    await page.click(p.tab ? `.tabs [aria-label="${p.tab}"]` : '.mini-button');
    await page.mouse.move(2, 2);
    await sleep(p.wait);
    await page.screenshot({ path: `docs/${p.name}.png` });
  }
  await browser.close();
};
await Promise.all([take(PICTURES.filter((_, i) => i % 2 === 0)), take(PICTURES.filter((_, i) => i % 2 === 1))]);
site.close();

/**
 * End-to-end tests against the built game: node e2e/run.ts [part ...]
 * Parts are independent, so they run side by side.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Browser, Page } from 'puppeteer-core';
import type { Game } from '../src/game/game.ts';
import type { State } from '../src/game/state.ts';
import { launch, serve, sleep, watchErrors } from './harness.ts';
import { traveller } from './states.ts';

type Part = (browser: Browser, url: string) => Promise<string>;
declare const game: Game;

/** Opens the game with a given save, or a new one. */
async function open(
  browser: Browser,
  url: string,
  save?: State,
  size = { width: 1180, height: 820 },
): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  await page.setViewport(size);
  const errors = watchErrors(page);
  await page.goto(`${url}icon.svg`);
  await page.evaluate((text) => {
    localStorage.clear();
    if (text) localStorage.setItem('dawdlemere-save', text);
  }, save && JSON.stringify(save));
  await page.goto(`${url}?test`);
  await page.waitForSelector('.stage');
  return { page, errors };
}
const tab = (page: Page, name: string): Promise<void> => page.click(`.tabs [aria-label="${name}"]`);
async function press(page: Page, scope: string, label: string | RegExp): Promise<void> {
  const [source, flags] = typeof label === 'string' ? [`^${label}`, ''] : [label.source, label.flags];
  const handle = await page.waitForFunction(
    (within, text, f) =>
      [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(
        (b) => !b.disabled && b.offsetParent && new RegExp(text, f).test(b.textContent ?? ''),
      ),
    { timeout: 5000 },
    scope,
    source,
    flags,
  );
  await (handle as Awaited<ReturnType<Page['$']>>)?.click();
}
const text = (page: Page, selector: string): Promise<string> => page.$eval(selector, (el) => (el as HTMLElement).innerText);

/** The page refreshes a few times a second, so words are waited for. */
async function reads(page: Page, selector: string, pattern: RegExp): Promise<void> {
  await page
    .waitForFunction(
      (at, source) => new RegExp(source).test((document.querySelector(at) as HTMLElement | null)?.innerText ?? ''),
      { timeout: 4000 },
      selector,
      pattern.source,
    )
    .catch(async () => assert.match(await text(page, selector), pattern));
}

/** The very first minute, by hand. */
const beginning: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url);
  await reads(page, '.log', /no hurry/);
  await reads(page, '.errand', /Out the Door/);
  await page.waitForFunction(() => game.state.counts.kills >= 3, { timeout: 60000 });
  await press(page, '.errand', 'Claim');
  await reads(page, '.errand', /Something That Hums/);
  await tab(page, 'Village');
  await press(page, '.row', 'Buy 1');
  assert.equal(await page.evaluate(() => game.state.buildings.beehive), 1);
  await press(page, '.errand', 'Claim');
  await tab(page, 'Work');
  await press(page, '.row', 'Start');
  await reads(page, '.place', /Felling apple logs/);
  await page.waitForFunction(() => (game.state.bank['log-1'] ?? 0) > 0, { timeout: 15000 });
  assert.deepEqual(errors, []);
  return 'three foes, a beehive and a log';
};

/** Clicks in the picture: grass, a foe, a secret, a wisp. */
const picture: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.secrets = [];
  save.task = save.last = { kind: 'field', field: 0 };
  save.act = { ...save.act, phase: 'walk', left: 1, foe: null, step: 0 };
  const { page, errors } = await open(browser, url, save);
  await sleep(1200);
  const box = await page.$eval('.stage canvas', (c) => {
    const r = c.getBoundingClientRect();
    return { x: r.left, y: r.top, k: r.width / 240 };
  });
  const at = (x: number, y: number): Promise<void> => page.mouse.click(box.x + x * box.k, box.y + y * box.k);
  const { tufts, secrets } = JSON.parse(readFileSync(new URL('../src/assets/rooms.json', import.meta.url), 'utf8'))['field-1'];
  const before = await page.evaluate(() => game.state.counts.cut);
  await at(tufts[0][0], tufts[0][1] - 5);
  await at(tufts[0][0], tufts[0][1] - 5);
  assert.equal(await page.evaluate(() => game.state.counts.cut), before + 1, 'grass is cut once');
  await at(secrets[0][0], secrets[0][1] - 8);
  await page.waitForFunction(() => game.state.secrets.includes(0), { timeout: 3000 });
  await page.evaluate(() => {
    game.state.wisp.next = 0;
  });
  await page.waitForFunction(() => game.state.wisp.left > 0 && game.state.wisp.left < 13);
  const wisps = await page.evaluate(() => game.state.counts.wisps);
  // It drifts, so follow its path until the hand is on it.
  for (let i = 0; i < 90 && (await page.evaluate(() => game.state.counts.wisps)) === wisps; i++) {
    const left = await page.evaluate(() => game.state.wisp.left);
    for (const x of [(16 - left) * 17 - 10, 250 - (16 - left) * 17]) await at(x, 30 + ((i * 11) % 80));
  }
  assert.equal(await page.evaluate(() => game.state.counts.wisps), wisps + 1);
  assert.deepEqual(errors, []);
  return 'grass, a secret and a wisp';
};

/** A guardian: the shield on the space bar stops the heavy blow. */
const guardian: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.auto = { ...save.auto, spin: false, bomb: false };
  const { page, errors } = await open(browser, url, save);
  await page.evaluate(() => {
    game.setTask({ kind: 'dungeon', region: 1 });
    game.state.act.step = 8;
  });
  await page.waitForFunction(() => (game.state.act.foe?.windup ?? 0) > 0 && (game.state.act.foe?.windup ?? 0) < 0.8, {
    timeout: 20000,
    polling: 30,
  });
  await reads(page, '.cast', /raises her needles/);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => (game.state.act.foe?.stun ?? 0) > 0, { timeout: 2500, polling: 30 });
  await page.evaluate(() => {
    if (game.state.act.foe) game.state.act.foe.hp = 1;
  });
  await page.waitForFunction(() => game.state.bosses[1] === 1, { timeout: 5000 });
  await page.waitForFunction(() => /Noon Bell/.test(document.querySelector('.log')?.textContent ?? ''));
  await page.waitForFunction(() => /Kettle Hills/.test(document.querySelector('.panel-body')?.textContent ?? ''));
  assert.deepEqual(errors, []);
  return 'blocked, staggered, beaten';
};

/** Gear, fittings, forging, improvements and a festival, all through the page. */
const errands: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url, traveller(1, 34));
  await tab(page, 'Hero');
  const bag = await page.evaluate(() => game.state.bag.length);
  await press(page, '.panel-body', 'Wear the best');
  await press(page, '.panel-body', 'Melt the rest');
  assert.ok((await page.evaluate(() => game.state.bag.length)) < bag);
  await press(page, '.strip', 'Fittings');
  const edge = await page.evaluate(() => game.state.fittings.edge);
  await page.click('.row .buy');
  assert.equal(await page.evaluate(() => game.state.fittings.edge), edge + 1);
  await tab(page, 'Work');
  await page.click('.skill[aria-label="Smithing"]');
  await page.click('.forge .slot:nth-child(4)');
  await reads(page, '.place', /Forging: Copper Shield/);
  await page.waitForFunction((n) => game.state.counts.crafted > n, { timeout: 12000 }, 41);
  await tab(page, 'Village');
  await press(page, '.strip', 'Festival');
  await press(page, '.panel-body', 'Hold the festival');
  await press(page, '.panel-body', 'Sure');
  assert.equal(await page.evaluate(() => game.state.counts.festivals), 1);
  await press(page, '.row', '1$');
  assert.deepEqual(await page.evaluate(() => game.state.perks), ['friends']);
  assert.deepEqual(errors, []);
  return 'dressed, whetted, forged, celebrated';
};

/** Every page of every panel fits its window, from phone to large screen. */
const panels: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url, traveller(3, 62));
  let seen = 0;
  // Music on, so that a mistake in it would show up as an error.
  await tab(page, 'Settings');
  await page.$$eval('input[type=range]', (sliders) => {
    for (const s of sliders as HTMLInputElement[]) {
      s.value = '0.5';
      s.dispatchEvent(new Event('input'));
    }
  });
  for (const [width, height] of [
    [360, 740],
    [820, 600],
    [1180, 820],
    [1920, 1080],
  ] as const) {
    await page.setViewport({ width, height });
    for (const name of ['World', 'Hero', 'Work', 'Village', 'Book', 'Settings']) {
      await tab(page, name);
      const pages = await page.$$eval('.panel-body > .strip:first-child button', (b) => b.length);
      for (let i = 0; i < Math.max(1, pages); i++) {
        if (pages) await page.click(`.panel-body > .strip:first-child button:nth-child(${i + 1})`);
        const wide = await page.evaluate(() => {
          const body = document.querySelector('.panel-body') as HTMLElement;
          return Math.max(body.scrollWidth - body.clientWidth, document.documentElement.scrollWidth - innerWidth);
        });
        assert.ok(wide <= 0, `${name} ${i} is ${wide}px too wide at ${width}`);
        seen++;
      }
    }
  }
  assert.deepEqual(errors, []);
  return `${seen} pages`;
};

/** Saving, coming back later, carrying the save elsewhere, and two windows at once. */
const saves: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.saved = Date.now() - 2 * 3600 * 1000;
  save.task = save.last = { kind: 'field', field: 2 };
  save.act = { ...save.act, phase: 'walk', left: 1, foe: null, step: 0 };
  const { page, errors } = await open(browser, url, save);
  await reads(page, '.report', /While you were away[\s\S]*2h 0m[\s\S]*Foes seen off/);
  await press(page, '.report', 'Good to be back');
  await page.evaluate(() => {
    game.state.gold = 123456;
  });
  await tab(page, 'Settings');
  await press(page, '.panel-body', 'Copy my save');
  const line = await page.$eval('textarea', (t) => t.value);
  assert.match(line, /^dawdlemere1:/);
  await page.reload();
  await page.waitForSelector('.stage');
  assert.ok((await page.evaluate(() => game.state.gold)) >= 123456, 'a reload keeps the game');

  await tab(page, 'Settings');
  await press(page, '.panel-body', 'Start over');
  await Promise.all([page.waitForNavigation(), press(page, '.panel-body', 'Really')]);
  await page.waitForSelector('.stage');
  assert.ok((await page.evaluate(() => game.state.counts.kills)) < 5);
  await tab(page, 'Settings');
  await page.$eval('textarea', (t) => {
    t.value = 'nonsense';
  });
  await press(page, '.panel-body', 'Load this save');
  await reads(page, '.bubble', /not a Dawdlemere save/);
  await page.$eval(
    'textarea',
    (t, v) => {
      t.value = v;
    },
    line,
  );
  await Promise.all([page.waitForNavigation(), press(page, '.panel-body', 'Load this save')]);
  await page.waitForSelector('.stage');
  assert.ok((await page.evaluate(() => game.state.counts.kills)) > 3000);

  const second = await browser.newPage();
  await second.goto(`${url}?test`);
  await second.waitForSelector('.stage');
  await page.waitForSelector('.elsewhere', { timeout: 3000 });
  assert.deepEqual(errors, []);
  return 'away, reload, start over, import, two windows';
};

/** After one visit, the game opens with its server gone. */
const offline: Part = async (browser) => {
  const site = await serve();
  const { page } = await open(browser, `${site.url}play/`);
  const ready = await page.evaluate(async () => {
    const wait = (ms: number): Promise<false> => new Promise((done) => setTimeout(() => done(false), ms));
    const started = await Promise.race([navigator.serviceWorker.ready.then(() => true), wait(8000)]);
    await wait(300);
    return started;
  });
  assert.ok(ready, 'the service worker did not start');
  site.close();
  await assert.rejects(fetch(site.url));
  await page.goto('about:blank');
  await page.goto(`${site.url}play/?test`);
  await page.waitForSelector('.stage');
  await page.waitForFunction(() => game.state.time > 0.5);
  return 'opened without a server';
};

/** The single file runs from anywhere, with its pictures inside. */
const single: Part = async (browser) => {
  const html = readFileSync(new URL('../dist/dawdlemere.html', import.meta.url), 'utf8');
  const host = await serve({ '/one': html });
  const page = await browser.newPage();
  const errors = watchErrors(page);
  await page.goto(`${host.url}one?test`);
  await page.waitForSelector('.stage');
  await sleep(1200);
  const colours = await page.$eval('.stage canvas', (c) => {
    const data = (c as HTMLCanvasElement).getContext('2d')?.getImageData(0, 0, 240, 160).data ?? [];
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4)
      seen.add(((data[i] as number) << 16) | ((data[i + 1] as number) << 8) | (data[i + 2] as number));
    return seen.size;
  });
  assert.ok(colours > 20, `only ${colours} colours drawn`);
  host.close();
  assert.deepEqual(errors, []);
  return `${(html.length / 1024).toFixed(0)} kB, ${colours} colours`;
};

const PARTS: Record<string, Part> = { beginning, picture, guardian, errands, panels, saves, offline, single };

const chosen = process.argv.slice(2);
const queue = (chosen.length ? chosen : Object.keys(PARTS)).map((name) => {
  if (!PARTS[name]) throw new Error(`Unknown part ${name}. Known: ${Object.keys(PARTS).join(' ')}`);
  return name;
});
const site = await serve();
let failed = 0;
const worker = async (): Promise<void> => {
  for (let name = queue.shift(); name; name = queue.shift()) {
    // One browser per part: tabs of one browser share their save, and slow each other down.
    const browser = await launch();
    const start = performance.now();
    try {
      const note = await (PARTS[name] as Part)(browser, `${site.url}play/`);
      console.log(`ok    ${name} (${((performance.now() - start) / 1000).toFixed(1)} s): ${note}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${name}: ${(error as Error).stack}`);
    }
    await browser.close();
  }
};
await Promise.all(Array.from({ length: Math.min(3, queue.length) }, worker));
site.close();
process.exit(failed ? 1 : 0);

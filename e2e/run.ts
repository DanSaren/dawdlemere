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
declare const scene: { duel(): { seen: boolean; far: number; at: number; roused: boolean } | null };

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
    if (text) localStorage.setItem('dawdlemere-save-2', text);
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

/** The very first minutes, by hand. */
const beginning: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url);
  await reads(page, '.log', /no hurry/);
  await reads(page, '.errand', /Out the Door/);
  await reads(page, '.sheet', /Puddlings, level 1/);
  // The first one in real time; the other two would only be more of the same.
  await page.waitForFunction(() => game.state.counts.kills >= 1, { timeout: 60000 });
  await page.evaluate(() => {
    while (game.state.counts.kills < 3) game.tick();
  });
  await press(page, '.errand', 'Claim');
  await reads(page, '.errand', /Mind the Hedges/);
  await tab(page, 'Skills');
  await page.click('.skill[aria-label="Woodcutting"]');
  await page.click('.tile[aria-label="Alder log"]');
  await reads(page, '.offer', /Needs Woodcutting 8/);
  await page.click('.tile[aria-label="Apple log"]');
  await reads(page, '.place', /Felling apple logs/);
  await reads(page, '.offer', /Teaches a lot/);
  await page.waitForFunction(() => (game.state.bank['log-1'] ?? 0) > 0, { timeout: 15000 });
  await tab(page, 'Village');
  assert.ok(await page.$eval('.order button', (b) => (b as HTMLButtonElement).disabled), 'a beehive takes wood and gold');
  await page.evaluate(() => {
    game.state.gold = 100;
    game.state.bank['log-1'] = 20;
  });
  await press(page, '.order', 'Build');
  assert.equal(await page.evaluate(() => game.state.buildings.beehive), 1);
  assert.equal(await page.evaluate(() => game.state.bank['log-1']), 14);
  assert.deepEqual(errors, []);
  return 'three foes, a log and a beehive';
};

const canvasBox = (page: Page): Promise<{ x: number; y: number; k: number }> =>
  page.$eval('.stage canvas', (c) => {
    const r = c.getBoundingClientRect();
    return { x: r.left, y: r.top, k: r.width / 240 };
  });

/** Clicks in the picture: grass, a secret, a wisp, buried treasure. */
const picture: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.spots = [];
  save.map = { field: 0, x: 60, y: 92 };
  save.task = save.last = { kind: 'field', field: 0 };
  save.act = { ...save.act, phase: 'walk', left: 1, foe: null, step: 0 };
  const { page, errors } = await open(browser, url, save);
  await sleep(1200);
  const box = await canvasBox(page);
  const at = (x: number, y: number): Promise<void> => page.mouse.click(box.x + x * box.k, box.y + y * box.k);
  const { tufts, secrets } = JSON.parse(readFileSync(new URL('../src/assets/rooms.json', import.meta.url), 'utf8'))['field-1'];
  const before = await page.evaluate(() => game.state.counts.cut);
  await at(tufts[0][0], tufts[0][1] - 5);
  await at(tufts[0][0], tufts[0][1] - 5);
  assert.equal(await page.evaluate(() => game.state.counts.cut), before + 1, 'grass is cut once');
  await at(secrets[0][0], secrets[0][1] - 8);
  await page.waitForFunction(() => game.state.spots.includes('field-1'), { timeout: 3000 });
  // The ground may be covered by somebody passing, so a few tries around the cross are fair.
  for (let i = 0; i < 12 && (await page.evaluate(() => game.state.map !== null)); i++) {
    await at(56 + (i % 4) * 3, 89 + (i % 3) * 3);
    await sleep(250);
  }
  assert.equal(await page.evaluate(() => game.state.counts.maps), 1, 'X marks the spot');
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
  return 'grass, a secret, a treasure and a wisp';
};

/** What nobody tells you: hens, rumours, coins, a song, and an old habit of the fingers. */
const oddities: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.songs = [];
  const { page, errors } = await open(browser, url, save);
  await tab(page, 'Village');
  await sleep(1200);
  const box = await canvasBox(page);
  const at = (x: number, y: number): Promise<void> => page.mouse.click(box.x + x * box.k, box.y + y * box.k);
  // The curtain opens in its own time, and somebody may be standing in front of the hen.
  for (const end = Date.now() + 15000; Date.now() < end && !(await page.evaluate(() => game.state.deeds.includes('hens'))); ) {
    await at(88, 55);
    await sleep(60);
  }
  assert.ok(await page.evaluate(() => game.state.deeds.includes('hens')), 'the hens have a limit');
  for (let i = 0; i < 5; i++) await at(40, 152);
  assert.ok(await page.evaluate(() => game.state.deeds.includes('wishing')));
  await at(167, 48);
  await reads(page, '.sheet', /Windmill/);
  for (const key of ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right']) await page.keyboard.press(`Arrow${key}` as 'ArrowUp');
  assert.ok(await page.evaluate(() => game.state.deeds.includes('code')));
  await page.keyboard.press('p');
  for (const n of '45453') await page.keyboard.press(n as '1');
  await page.waitForFunction(() => game.state.songs.includes('wick') && game.state.wisp.left > 0, { timeout: 3000 });
  await page.keyboard.press('Escape');
  await tab(page, 'Journal');
  await page.click('.pages [aria-label="Songs"]');
  await reads(page, '.page', /Wick and Wisp/);
  assert.deepEqual(errors, []);
  return 'hens, coins, a code and a song';
};

/** A guardian: the shield on the space bar stops the heavy blow. */
const guardian: Part = async (browser, url) => {
  const save = traveller(1, 34);
  for (const id of Object.keys(save.auto) as (keyof typeof save.auto)[]) save.auto[id] = false;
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
  await page.waitForFunction(() => /Kettle Hills/.test(document.querySelector('.land')?.textContent ?? ''));
  await reads(page, '.sheet', /Whistling Shelf/);
  assert.deepEqual(errors, []);
  return 'blocked, staggered, beaten';
};

/** Whoever is fought can be seen, and whoever bites is there to bite. */
const chase: Part = async (browser, url) => {
  const save = traveller(3, 58);
  for (const id of Object.keys(save.auto) as (keyof typeof save.auto)[]) save.auto[id] = false;
  save.bank['rune-6'] = 900;
  const { page, errors } = await open(browser, url, save);
  await sleep(1500);
  const notes: string[] = [];
  // Easy prey for a staff, a long fight for a staff, and one for a sword.
  for (const [staff, at] of [
    [true, 1],
    [true, 9],
    [false, 9],
  ] as const) {
    const seen = await page.evaluate(
      async (withStaff, field) => {
        const { state } = game;
        state.gear.weapon = { id: 7000 + field, kind: withStaff ? 'staff' : 'sword', tier: 5, rarity: 1, stats: {} };
        game.changed();
        game.setTask({ kind: 'field', field });
        const blows: number[] = [];
        let [aimed, blind] = [0, 0];
        game.on((e) => {
          const now = scene.duel();
          state.hp = game.derived.maxHp;
          if (e.type === 'cast' || e.type === 'swing') {
            aimed++;
            if (!now?.seen) blind++;
          }
          if ((e.type === 'hurt' || e.type === 'blocked') && now) blows.push(now.far);
        });
        // Whoever has not been hit yet must not come any closer than a few idle steps.
        let [creeping, last] = [0, null as ReturnType<typeof scene.duel>];
        const watch = setInterval(() => {
          const now = scene.duel();
          if (now?.seen && !now.roused && last && !last.roused && Math.abs(now.at - last.at) < 40)
            creeping = Math.max(creeping, Math.abs(now.at - last.at) * 10);
          last = now;
        }, 100);
        await new Promise((done) => setTimeout(done, 9000));
        clearInterval(watch);
        game.setTask({ kind: 'field', field: 0 });
        return { aimed, blind, blows, creeping };
      },
      staff,
      at,
    );
    assert.ok(seen.aimed > 2, 'somebody was fought');
    assert.equal(seen.blind, 0, 'and could be seen every time');
    assert.ok(seen.creeping < 26, `nobody comes running before the first blow: ${seen.creeping.toFixed(0)} units a second`);
    const far = Math.max(0, ...seen.blows);
    assert.ok(far < 34, `whoever bites is close enough to: ${far.toFixed(0)} units away`);
    notes.push(`${seen.aimed}/${seen.blows.length}/${far.toFixed(0)}`);
  }
  assert.deepEqual(errors, []);
  return `blows given, taken, and the furthest bite: ${notes.join(', ')}`;
};

/** Nothing on the map gets in the way of anything else on it, however wide the window is, and every place answers. */
const chart: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url, traveller(4, 78));
  await tab(page, 'Map');
  const counts: number[] = [];
  for (const all of [false, true]) {
    await page.evaluate((everything) => {
      game.state.bosses.fill(1);
      if (everything) game.state.kills.fill(9999);
      game.changed();
    }, all);
    for (const [width, height] of [
      [360, 740],
      [1180, 820],
      [1920, 1080],
    ] as const) {
      await page.setViewport({ width, height });
      await sleep(400);
      const { found, crossed, deaf } = await page.evaluate(() => {
        const marks = [...document.querySelectorAll<HTMLElement>('.mark')];
        const name = (m: Element): string => m.getAttribute('aria-label') ?? '?';
        const boxes = marks.map((m) => {
          const parts = [m, ...m.querySelectorAll('.figure, .base')].map((n) => n.getBoundingClientRect());
          return [
            Math.min(...parts.map((r) => r.left)),
            Math.min(...parts.map((r) => r.top)),
            Math.max(...parts.map((r) => r.right)),
            Math.max(...parts.map((r) => r.bottom)),
          ] as const;
        });
        const crossed: string[] = [];
        boxes.forEach(([l, t, r, b], i) => {
          boxes.slice(i + 1).forEach(([u, v, x, y], j) => {
            const [wide, high] = [Math.min(r, x) - Math.max(l, u), Math.min(b, y) - Math.max(t, v)];
            if (wide > 0 && high > 0)
              crossed.push(
                `${name(marks[i] as Element)} and ${name(marks[i + 1 + j] as Element)} by ${wide.toFixed(0)}x${high.toFixed(0)}`,
              );
          });
        });
        const deaf = marks.filter((m) => {
          m.scrollIntoView({ block: 'center' });
          const r = m.getBoundingClientRect();
          return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.mark') !== m;
        });
        return { found: marks.length, crossed, deaf: deaf.map(name) };
      });
      assert.deepEqual(crossed, [], `at ${width}`);
      assert.deepEqual(deaf, [], `at ${width}`);
      counts.push(found);
    }
  }
  await page.click('.mark[aria-label="Tanglewood"]');
  await reads(page, '.sheet', /Gloaming Clearing/);
  await page.click('.mark[aria-label="The Silent Belfry"]');
  await reads(page, '.sheet', /Go down/);
  assert.deepEqual(errors, []);
  return `${counts[0]} places, none in the way of another`;
};

/** Gear, enchanting, forging, farming, brewing, building and a festival, all through the page. */
const errands: Part = async (browser, url) => {
  const save = traveller(1, 40);
  save.gold = 1e6;
  for (const id of Object.keys(save.bank)) save.bank[id] = 500;
  const { page, errors } = await open(browser, url, save);
  await tab(page, 'Inventory');
  const bag = await page.evaluate(() => game.state.bag.length);
  await press(page, '.panel-body', 'Wear the best');
  await press(page, '.panel-body', 'Salvage the rest');
  assert.ok((await page.evaluate(() => game.state.bag.length)) < bag);
  await page.click('.doll .at-body');
  await page.click('.medals .tile:not(.locked):not(.on)');
  assert.equal(await page.evaluate(() => game.state.counts.enchanted), 1);
  await reads(page, '.detail', /Warding|Vitality|Thorns/);

  // A bag that is still out there shows how far along it is, and leads to where it is earned.
  await reads(page, '.bags .tile:nth-child(3)', /^\d\/5$/);
  await page.evaluate(() => (game.state.counts.maps = 5));
  await reads(page, '.bags .tile:nth-child(3)', /^\+8$/);
  await reads(page, '.log', /Digger’s Haversack! Room for 8 more/);
  await page.click('.bags .tile.locked');
  await page.waitForSelector('.bags', { hidden: true });

  await tab(page, 'Skills');
  await page.click('.skill[aria-label="Cooking"]');
  await page.click('.path .tile:last-child');
  await reads(page, '.talent', /Bottomless Ladle.*In \d+ levels/s);
  await page.click('.path .tile:first-child');
  await reads(page, '.talent', /Pinch of Salt.*Learned/s);

  await page.click('.skill[aria-label="Smithing"]');
  await page.click('.metals .tile:nth-child(1)');
  await page.click('.tile[aria-label="Shield"]');
  await press(page, '.offer', 'Forge');
  await reads(page, '.place', /Forging: Copper Shield/);
  await page.waitForFunction((n) => game.state.counts.crafted > n, { timeout: 12000 }, 41);
  await press(page, '.row', 'Make');
  assert.ok(await page.evaluate(() => game.state.tools.axe > 2));

  await page.click('.skill[aria-label="Farming"]');
  const crops = await page.evaluate(() => game.state.counts.harvested);
  await press(page, '.panel-body', 'Pick what is ripe');
  assert.ok((await page.evaluate(() => game.state.counts.harvested)) > crops);
  await page.click('.tile[aria-label="Clover"]');
  await page.click('.bed:nth-child(2)');
  assert.equal(await page.evaluate(() => game.state.patches[1]?.crop), 0);

  await page.click('.skill[aria-label="Alchemy"]');
  await page.$$eval('.tile[aria-label="Barley Brew"]', (tiles) => (tiles.at(-1) as HTMLElement).click());
  await page.waitForFunction(() => game.state.flasks.some((f) => f.tier === 1), { timeout: 3000 });

  await tab(page, 'Village');
  const hens = await page.evaluate(() => game.state.buildings.henhouse ?? 0);
  await page.click('.house-tile[aria-label="Henhouse"]');
  await press(page, '.order', 'Improve');
  assert.equal(await page.evaluate(() => game.state.buildings.henhouse), hens + 1);
  await press(page, '.panel-body', 'Lantern Festival');
  await press(page, '.order', 'Hold it');
  assert.equal(await page.evaluate(() => game.state.counts.festivals), 1);
  await press(page, '.row', '2$');
  assert.deepEqual(await page.evaluate(() => game.state.wishes), ['friends']);
  assert.deepEqual(errors, []);
  return 'dressed, enchanted, forged, harvested, drunk, built, celebrated';
};

/** Every page of every panel fits its window, from phone to large screen. */
const panels: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url, traveller(3, 62));
  let seen = 0;
  const tooWide: string[] = [];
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
    for (const name of ['Map', 'Inventory', 'Skills', 'Village', 'Journal', 'Settings']) {
      await tab(page, name);
      const inside = name === 'Skills' ? '.skills button' : '.panel-body > .strip:first-child button';
      const pages = await page.$$eval(inside, (b) => b.length);
      for (let i = 0; i < Math.max(1, pages); i++) {
        if (pages) await page.click(`${inside}:nth-child(${i + 1})`);
        const wide = await page.evaluate(() => {
          const body = document.querySelector('.panel-body') as HTMLElement;
          return Math.max(body.scrollWidth - body.clientWidth, document.documentElement.scrollWidth - innerWidth);
        });
        if (wide > 0) tooWide.push(`${name} ${i} by ${wide}px at ${width}`);
        seen++;
      }
    }
  }
  assert.deepEqual(tooWide, []);
  assert.deepEqual(errors, []);
  return `${seen} pages`;
};

/** Coming back later finds everything as it was; saves travel; two windows do not fight. */
const saves: Part = async (browser, url) => {
  const save = traveller(1, 34);
  save.task = save.last = { kind: 'field', field: 2 };
  save.act = { ...save.act, phase: 'walk', left: 1, foe: null, step: 0 };
  // What the first edition used to do with time that passed while it was closed.
  Object.assign(save, { saved: Date.now() - 2 * 3600 * 1000 });
  const { page, errors } = await open(browser, url, save);
  const gone = await page.evaluate(() => ({ time: game.state.time, kills: game.state.counts.kills }));
  assert.ok(gone.time - save.time < 30, `${gone.time - save.time}s passed by themselves`);
  assert.ok(gone.kills - save.counts.kills < 10);
  await page.reload();
  await sleep(2500);
  await page.waitForSelector('.stage');
  assert.ok((await page.evaluate(() => game.state.time)) - gone.time < 20, 'closing the game stops the clock');
  await page.evaluate(() => {
    game.state.gold = 123456;
  });
  await tab(page, 'Settings');
  await press(page, '.panel-body', 'Copy my save');
  const line = await page.$eval('textarea', (t) => t.value);
  assert.match(line, /^dawdlemere2:/);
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
  return 'closed, reload, start over, import, two windows';
};

/** Somebody who played the first edition starts anew, keeps their friends, and loses nothing. */
const veteran: Part = async (browser, url) => {
  const { page } = await open(browser, url);
  await page.evaluate(() => {
    dispatchEvent(new Event('dawdlemere-stop'));
    localStorage.clear();
    localStorage.setItem('dawdlemere-save', JSON.stringify({ version: 1, xp: {}, gold: 5e9, time: 9000, pets: ['pet-heron'] }));
  });
  await page.reload();
  await page.waitForSelector('.stage');
  assert.deepEqual(await page.evaluate(() => [game.state.gold < 100, game.state.pets, game.derived.totalLevel < 20]), [
    true,
    ['pet-heron'],
    true,
  ]);
  assert.match(await page.evaluate(() => localStorage.getItem('dawdlemere-save') ?? ''), /5000000000/);
  return 'old save untouched, heron present';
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

const PARTS: Record<string, Part> = {
  beginning,
  picture,
  oddities,
  guardian,
  chase,
  chart,
  errands,
  panels,
  saves,
  veteran,
  offline,
  single,
};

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

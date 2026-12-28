import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

/** Serves dist/ in a subfolder, the way a site that hosts Dawdlemere would. */
export async function serve(pages: Record<string, string> = {}): Promise<{ url: string; close: () => void }> {
  const root = fileURLToPath(new URL('../dist/', import.meta.url));
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
    if (path === '/favicon.ico') return void response.writeHead(204).end();
    if (pages[path]) return void response.setHeader('content-type', 'text/html').end(pages[path]);
    const file = join(root, normalize(path.replace('/play/', '/')).replace(/^\/$/, 'index.html'));
    try {
      const body = await readFile(file);
      response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream').end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}

const BROWSERS = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/firefox'];

export async function launch(): Promise<Browser> {
  const executablePath = process.env.BROWSER_PATH ?? BROWSERS.find(existsSync);
  if (!executablePath) throw new Error('No browser found: set BROWSER_PATH');
  const firefox = executablePath.includes('firefox');
  return puppeteer.launch({
    executablePath,
    browser: firefox ? 'firefox' : 'chrome',
    headless: true,
    args: firefox ? [] : ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
    extraPrefsFirefox: { 'media.autoplay.default': 0, 'media.cubeb.backend': 'null' },
  });
}

/** Collects everything the page complains about. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String((e as Error).stack ?? e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

export const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

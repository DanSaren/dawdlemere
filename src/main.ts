import './styles/index.css';
import atlasUrl from './assets/atlas.png';
import { Game } from './game/game.ts';
import { newState } from './game/state.ts';
import { loadSave } from './platform/save.ts';
import { Atlas, loadImage } from './scene/atlas.ts';
import { App } from './ui/app.ts';
import { setSheetSize } from './ui/icon.ts';

const root = document.getElementById('app') as HTMLElement;

try {
  const [sheet] = await Promise.all([loadImage(atlasUrl), document.fonts.load('20px Jersey').catch(() => [])]);
  setSheetSize(sheet.width, sheet.height);
  const game = new Game(loadSave() ?? newState(crypto.getRandomValues(new Int32Array(1))[0]));
  new App(root, game, new Atlas(sheet)).start();
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { game });
} catch (error) {
  root.textContent = `Dawdlemere could not start: ${(error as Error).message}`;
  throw error;
}

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http') && !('__TAURI__' in window))
  void navigator.serviceWorker.register('./sw.js').catch(() => {});

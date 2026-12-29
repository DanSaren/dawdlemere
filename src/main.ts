import './styles/index.css';
import atlasUrl from './assets/atlas.png';
import wardrobeUrl from './assets/wardrobe.png';
import { Game } from './game/game.ts';
import { newState } from './game/state.ts';
import { befriend } from './game/systems/finds.ts';
import { loadSave, veteran } from './platform/save.ts';
import { loadImage, openAtlas } from './scene/atlas.ts';
import { App } from './ui/app.ts';
import { setSheetSize } from './ui/icon.ts';

const root = document.getElementById('app') as HTMLElement;

try {
  const [sheet, clothes] = await Promise.all([
    loadImage(atlasUrl),
    loadImage(wardrobeUrl),
    document.fonts.load('20px Jersey').catch(() => []),
  ]);
  setSheetSize(sheet.width, sheet.height);
  const save = loadSave();
  const game = new Game(save ?? newState(crypto.getRandomValues(new Int32Array(1))[0]));
  const app = new App(root, game, openAtlas(sheet, clothes));
  app.start();
  if (!save) for (const pet of veteran()) befriend(game, pet);
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { game, scene: app.scene });
} catch (error) {
  root.textContent = `Dawdlemere could not start: ${(error as Error).message}`;
  throw error;
}

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http') && !('__TAURI__' in window))
  void navigator.serviceWorker.register('./sw.js').catch(() => {});

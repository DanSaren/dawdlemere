import { button, el } from '../../core/dom.ts';
import { openExternal } from '../../platform/native.ts';
import { clearSave, exportSave, importSave, writeSave } from '../../platform/save.ts';
import { saveSettings } from '../../platform/settings.ts';
import type { PanelBuilder } from '../context.ts';
import { heading, note } from './parts.ts';

const HOME = 'https://github.com/DanSaren/dawdlemere';

export const settingsPanel: PanelBuilder = (ui) => {
  const { settings, game } = ui;
  const slider = (label: string, key: 'effects' | 'music'): HTMLElement => {
    const input = Object.assign(el('input'), { type: 'range', min: '0', max: '1', step: '0.05', value: String(settings[key]) });
    input.addEventListener('input', () => {
      settings[key] = Number(input.value);
      saveSettings(settings);
      if (key === 'effects') ui.click();
    });
    return el('label', 'field', label, input);
  };
  const check = (label: string, about: string, key: 'calm' | 'background'): HTMLElement => {
    const input = Object.assign(el('input'), { type: 'checkbox', checked: settings[key] });
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      saveSettings(settings);
    });
    return el('label', 'check tall', input, el('span', '', label, el('small', '', about)));
  };

  const area = el('textarea');
  area.rows = 4;
  area.spellcheck = false;
  area.setAttribute('aria-label', 'Your save as text');
  area.placeholder = 'Paste a save here to load it';
  const restart = (): void => {
    // The page must not write the old game over the new one while it closes.
    window.dispatchEvent(new Event('dawdlemere-stop'));
    location.reload();
  };
  const load = button(
    '',
    () => {
      try {
        const state = importSave(area.value);
        window.dispatchEvent(new Event('dawdlemere-stop'));
        writeSave(state);
        restart();
      } catch (error) {
        ui.say((error as Error).message);
      }
    },
    'Load this save',
  );
  const copy = button(
    '',
    async () => {
      area.value = exportSave(game.state);
      area.select();
      try {
        await navigator.clipboard.writeText(area.value);
        ui.say('Copied. Paste it into Dawdlemere on another machine.');
      } catch {
        ui.say('Copy the marked text and paste it on another machine.');
      }
    },
    'Copy my save',
  );
  let sure = 0;
  const wipe = button(
    'danger-button',
    () => {
      if (Date.now() - sure < 5000) {
        window.dispatchEvent(new Event('dawdlemere-stop'));
        clearSave();
        return restart();
      }
      sure = Date.now();
      wipe.textContent = 'Really forget everything?';
      setTimeout(() => (wipe.textContent = 'Start over'), 5000);
    },
    'Start over',
  );

  const link = Object.assign(el('a', '', 'github.com/DanSaren/dawdlemere'), { href: HOME, target: '_blank', rel: 'noopener' });
  link.addEventListener('click', openExternal);

  return [
    heading('Sound'),
    slider('Effects', 'effects'),
    slider('Music', 'music'),
    check('Heard from the background', 'Rare finds and new levels chime while you are in another window', 'background'),
    heading('Picture'),
    check('Calm picture', 'Fewer frames and no shaking, for old machines and tired eyes', 'calm'),
    heading('Your save'),
    note('The game saves itself. While it is closed, the world waits for you. Copy the save to move it to another computer.'),
    area,
    el('div', 'buttons', copy, load, wipe),
    heading('About'),
    note(`Dawdlemere ${__APP_VERSION__}. Free and open source.`),
    link,
  ];
};

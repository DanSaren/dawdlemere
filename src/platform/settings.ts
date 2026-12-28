export interface Settings {
  effects: number;
  music: number;
  /** Fewer frames and no shaking: easy on the eyes and on old machines. */
  calm: boolean;
  /** Sounds while another window has the attention: only for great moments. */
  background: boolean;
  mini: boolean;
}

const KEY = 'dawdlemere-settings';
const DEFAULTS: Settings = { effects: 0.5, music: 0, calm: false, background: true, mini: false };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}
export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage may be closed, in a private window for example. The game still runs.
  }
}

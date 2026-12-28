interface TauriGlobal {
  readonly core: { invoke(command: string, args?: Record<string, unknown>): Promise<unknown> };
}
const tauri = (window as { __TAURI__?: TauriGlobal }).__TAURI__;

/** True inside the desktop app, false on a web page. */
export const isNative = tauri !== undefined;

/** Shrinks the window to the picture and keeps it above the others. */
export function setMiniWindow(on: boolean): void {
  void tauri?.core.invoke('set_mini', { on }).catch(() => {});
}

/** In the desktop app, links open in the system browser; on the web the link simply works. */
export function openExternal(event: Event): void {
  if (!tauri) return;
  event.preventDefault();
  void tauri.core.invoke('open_link', { url: (event.currentTarget as HTMLAnchorElement).href }).catch(() => {});
}

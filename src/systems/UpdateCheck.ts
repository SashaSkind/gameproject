import { Overlay } from '../ui/Overlay';

declare const __BUILD_ID__: string;

/**
 * Every minute, ask the server which version is live. If a newer one was deployed while the game is open,
 * show an "Update" button (progress is saved in the browser, so reloading is safe).
 */
export function startUpdateCheck(): void {
  if (import.meta.env.DEV) return;
  let shown = false;
  const check = async () => {
    if (shown) return;
    try {
      const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return;
      const v = (await r.json()) as { build?: string };
      if (v.build && v.build !== __BUILD_ID__) {
        shown = true;
        Overlay.showUpdate();
      }
    } catch {
      /* offline: try again later */
    }
  };
  setInterval(() => void check(), 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
}

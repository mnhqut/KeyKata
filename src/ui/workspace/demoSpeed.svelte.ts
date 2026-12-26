import { loadSettings, type Settings } from '../../core/settings';

/** The demo speed of the top bar (0.5×, 1×, 2×), kept in sync while the calling component is mounted. */
export function syncedDemoSpeed(): { readonly current: number } {
  let speed = $state(loadSettings().speed);
  $effect(() => {
    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<Settings>).detail;
      if (detail?.speed) speed = detail.speed;
    };
    window.addEventListener('keykata:settings', onSettings);
    return () => window.removeEventListener('keykata:settings', onSettings);
  });
  return {
    get current() {
      return speed;
    },
  };
}

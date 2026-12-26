import { syncedDemoSpeed } from '../../ui/workspace/demoSpeed.svelte';

/** Owned by the view, so a Replay still pending survives the workspace being unmounted with its board. */
export interface QuickStart {
  pending: boolean;
}

/** Beat counter of the looping demo. It starts over at beat 0 whenever the step key changes. */
export function demoClock(stepKey: () => string, lastBeat: () => number, quickStart: () => QuickStart) {
  const speed = syncedDemoSpeed();
  let beat = $state(0);
  let replayTick = $state(0);

  $effect(() => {
    if (!stepKey()) return;
    void replayTick;
    beat = 0;
  });

  $effect(() => {
    if (!stepKey() || beat >= lastBeat()) return;
    const isQuick = beat === 0 && quickStart().pending;
    if (isQuick) quickStart().pending = false;
    const baseMs = isQuick ? 250 : beat === 0 ? 1500 : 1300;
    const timer = setTimeout(
      () => {
        beat = beat + 1;
      },
      Math.round(baseMs / speed.current),
    );
    return () => clearTimeout(timer);
  });

  return {
    get beat() {
      return beat;
    },
    replay(e: MouseEvent) {
      e.stopPropagation();
      (e.currentTarget as HTMLElement).blur();
      quickStart().pending = true;
      replayTick++;
    },
  };
}

let ctx: AudioContext | null = null;
let stopCurrent: (() => void) | null = null;
let lastPlayback: { steps: number[][]; stepSec: number; rootMidi: number } | null = null;

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Stops any currently playing ear-training prompt so notes never bleed across exercises. */
export function stopEarAudio() {
  stopCurrent?.();
  stopCurrent = null;
}

/**
 * Plays a sequence of relative semitone steps transposed to `rootMidi` using a warm triangle + sine synth.
 * Calls `onStep(index)` as each step starts and `onStep(-1)` when playback finishes.
 */
export function playEarPrompt(
  steps: number[][],
  stepSec: number,
  rootMidi: number,
  onStep?: (stepIndex: number) => void,
): () => void {
  stopEarAudio();
  lastPlayback = { steps, stepSec, rootMidi };

  if (typeof AudioContext === 'undefined') return () => {};
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    return () => {};
  }

  const audio = ctx;
  const master = new GainNode(audio, { gain: 1 });
  master.connect(audio.destination);
  const oscillators: OscillatorNode[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  let stopped = false;

  const base = audio.currentTime + 0.04;
  steps.forEach((chord, idx) => {
    const start = base + idx * stepSec;
    const isLast = idx === steps.length - 1;
    const sustain = isLast ? Math.max(1.2, stepSec * 2) : Math.max(0.45, stepSec * 1.4);
    const peak = 0.28 / Math.sqrt(Math.max(1, chord.length));

    for (const semi of chord) {
      const freq = frequency(rootMidi + semi);
      // Blend triangle fundamental with a soft sine octave harmonic for a clear piano-like timbre.
      for (const [type, mult, level] of [
        ['triangle', 1, peak],
        ['sine', 2, peak * 0.2],
      ] as const) {
        const osc = new OscillatorNode(audio, { type, frequency: freq * mult });
        const gain = new GainNode(audio, { gain: 0 });
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(level, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + sustain);
        osc.connect(gain).connect(master);
        osc.start(start);
        osc.stop(start + sustain + 0.05);
        oscillators.push(osc);
      }
    }

    if (onStep) {
      timers.push(setTimeout(() => !stopped && onStep(idx), Math.round(idx * stepSec * 1000)));
    }
  });

  if (onStep) {
    const totalMs = Math.round(((steps.length - 1) * stepSec + 0.5) * 1000);
    timers.push(setTimeout(() => !stopped && onStep(-1), totalMs));
  }

  const cancel = () => {
    if (stopped) return;
    stopped = true;
    for (const t of timers) clearTimeout(t);
    try {
      master.gain.setTargetAtTime(0, audio.currentTime, 0.015);
      for (const osc of oscillators) {
        try {
          osc.stop(audio.currentTime + 0.05);
        } catch {
          // already stopped
        }
      }
    } catch {
      // context closed
    }
    onStep?.(-1);
  };

  stopCurrent = cancel;
  return cancel;
}

/** Replays the most recently played prompt at the exact same root pitch. */
export function replayLastEarPrompt(onStep?: (stepIndex: number) => void): () => void {
  if (!lastPlayback) return () => {};
  return playEarPrompt(lastPlayback.steps, lastPlayback.stepSec, lastPlayback.rootMidi, onStep);
}

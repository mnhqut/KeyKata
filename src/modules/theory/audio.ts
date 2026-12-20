let ctx: AudioContext | null = null;

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Plucked-string-like tone per note: quick attack, exponential decay. */
export function playNotes(midis: number[], delay = 0) {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  const start = ctx.currentTime + delay;
  const peak = 0.3 / Math.sqrt(midis.length);
  for (const midi of midis) {
    const osc = new OscillatorNode(ctx, { type: 'triangle', frequency: frequency(midi) });
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.6);
  }
}

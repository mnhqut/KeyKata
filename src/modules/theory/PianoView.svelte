<script lang="ts">
  import { onMount } from 'svelte';
  import { playNotes } from './audio';
  import { isComplete, type TheoryState } from './model';
  import { isBlack, midiPc, parseNote, PC_NAMES, PIANO_KEYS, pitchClass, stripOctave } from './music';
  import Staff from './Staff.svelte';

  let { state: chord, demo }: { state: TheoryState; demo: boolean } = $props();

  const WHITE_REM = 3;
  const BLACK_REM = 1.9;

  const keys = PIANO_KEYS.map((k, i) => {
    const whitesBefore = PIANO_KEYS.slice(0, i).filter((p) => !isBlack(p.midi)).length;
    const black = isBlack(k.midi);
    return { ...k, black, left: black ? whitesBefore * WHITE_REM - BLACK_REM / 2 : whitesBefore * WHITE_REM };
  });
  const width = keys.filter((k) => !k.black).length * WHITE_REM;

  // Physical keys are fixed; the printed letter depends on the layout (Chromium can tell us, others get QWERTY).
  let layout = $state<Map<string, string> | null>(null);
  const defaultLabel = (code: string) => (code === 'Semicolon' ? ';' : code.slice(3));
  const label = (code: string) => (layout?.get(code) ?? defaultLabel(code)).toUpperCase();

  onMount(() => {
    if (demo) return;
    const keyboard = (navigator as Navigator & { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } }).keyboard;
    keyboard?.getLayoutMap().then((m) => (layout = m), () => {});
  });

  /** Played keys show the target's own spelling; a wrong key gets a generic name. */
  const spelled = $derived(new Map(chord.target.map((n) => [pitchClass(parseNote(n)), stripOctave(n)])));

  $effect(() => {
    if (demo || chord.last === null) return;
    playNotes([chord.last]);
    if (chord.target.length > 1 && isComplete(chord)) playNotes([...chord.played].sort((a, b) => a - b), 0.3);
  });
</script>

{#if demo}
  {#if chord.clef}
    <Staff clef={chord.clef} note={chord.target[0]} />
  {:else}
    <p class="symbol">{chord.symbol}</p>
  {/if}
{:else}
  <div class="piano" style:width="{width}rem">
    {#each keys as k (k.code)}
      <div
        class="key"
        class:black={k.black}
        class:played={chord.played.includes(k.midi)}
        class:wrong={chord.wrong === k.midi}
        style:left="{k.left}rem"
      >
        <span class="note">
          {#if chord.played.includes(k.midi)}{spelled.get(midiPc(k.midi))}{:else if chord.wrong === k.midi}{PC_NAMES[
              midiPc(k.midi)
            ]}{:else if k.midi % 12 === 0}C{k.midi / 12 - 1}{/if}
        </span>
        <kbd>{label(k.code)}</kbd>
      </div>
    {/each}
  </div>
  {#if chord.wrong !== null}
    <p class="typo">
      ✗ {PC_NAMES[midiPc(chord.wrong)]}{chord.clef ? ' is not the note shown' : ` is not in ${chord.symbol}`}
    </p>
  {/if}
{/if}

<style>
  .symbol {
    margin: 0;
    font: 600 3rem/1.2 system-ui, sans-serif;
    text-align: center;
  }
  .piano {
    position: relative;
    height: 9rem;
    margin: 0 auto;
  }
  .key {
    position: absolute;
    top: 0;
    box-sizing: border-box;
    width: 3rem;
    height: 9rem;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 0.3rem;
    padding-bottom: 0.4rem;
    background: var(--fg);
    color: var(--bg);
    border: 1px solid var(--bg);
    border-radius: 0 0 5px 5px;
  }
  .key.black {
    z-index: 1;
    width: 1.9rem;
    height: 5.6rem;
    background: #2a2e35;
    color: var(--fg);
  }
  .key.played {
    background: var(--accent);
    color: var(--bg);
  }
  .key.wrong {
    background: var(--wrong);
    color: var(--bg);
  }
  .note {
    min-height: 1.2em;
    font-weight: 600;
    font-size: 0.85rem;
  }
  kbd {
    font: 0.75rem ui-monospace, monospace;
    opacity: 0.7;
  }
  .typo {
    margin: 0.5rem 0 0;
    color: var(--wrong);
    font-size: 0.9rem;
    text-align: center;
  }
</style>

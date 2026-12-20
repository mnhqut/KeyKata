<script lang="ts">
  import { ledgerLines, parsePitch, staffPosition, type Clef } from './music';

  let { clef, note }: { clef: Clef; note: string } = $props();

  const GAP = 10;
  const BOTTOM_Y = 80;
  const NOTE_X = 110;
  const y = (position: number) => BOTTOM_Y - (position * GAP) / 2;

  // Glyph baselines measured on Noto Music (G curl on line 2, F dots around line 4, C clef centred on line 3);
  // other fonts may sit slightly off.
  const CLEFS: Record<Clef, { glyph: string; baseline: number }> = {
    treble: { glyph: '𝄞', baseline: 80 },
    bass: { glyph: '𝄢', baseline: 76 },
    alto: { glyph: '𝄡', baseline: 80 },
  };

  const position = $derived(staffPosition(clef, note));
  const acc = $derived(parsePitch(note).note.acc);
  const ledgers = $derived.by(() => {
    const n = ledgerLines(position);
    return Array.from({ length: n }, (_, i) => (position < 0 ? -2 - 2 * i : 10 + 2 * i));
  });
</script>

<svg viewBox="0 0 160 120" role="img" aria-label="{clef} clef note">
  {#each [0, 2, 4, 6, 8] as line (line)}
    <line x1="8" x2="152" y1={y(line)} y2={y(line)} />
  {/each}
  <text class="clef" x="14" y={CLEFS[clef].baseline}>{CLEFS[clef].glyph}</text>
  {#each ledgers as line (line)}
    <line x1={NOTE_X - 12} x2={NOTE_X + 12} y1={y(line)} y2={y(line)} />
  {/each}
  {#if acc !== 0}
    <!-- Baseline offsets measured on Noto Music: a sharp centres on its baseline - 7, a flat's bowl sits on it. -->
    <text class="acc" class:flat={acc < 0} x={NOTE_X - 11} y={y(position) + (acc > 0 ? 7 : 4)}>{acc > 0 ? '♯' : '♭'}</text>
  {/if}
  <ellipse cx={NOTE_X} cy={y(position)} rx="6.5" ry="4.6" transform="rotate(-20 {NOTE_X} {y(position)})" />
</svg>

<style>
  svg {
    display: block;
    width: 22rem;
    margin: 0 auto;
    overflow: visible;
  }
  line {
    stroke: var(--fg);
    stroke-width: 1;
  }
  ellipse {
    fill: none;
    stroke: var(--fg);
    stroke-width: 2.2;
  }
  text {
    fill: var(--fg);
    font-family: 'Noto Music', 'Bravura', 'Segoe UI Symbol', 'Apple Symbols', 'FreeSerif', serif;
  }
  .clef {
    font-size: 40px;
  }
  .acc {
    font-size: 24px;
    text-anchor: end;
  }
  .acc.flat {
    font-size: 30px;
  }
</style>

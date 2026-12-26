<script lang="ts">
  import { formatFrac, type Matrix } from './math';

  let {
    matrix,
    labels = false,
    leading = [],
    targetRow = -1,
    sourceRow = -1,
    formulas = null,
    compact = false,
  }: {
    matrix: Matrix;
    labels?: boolean;
    leading?: (number | null)[];
    targetRow?: number;
    sourceRow?: number;
    formulas?: string[][] | null;
    compact?: boolean;
  } = $props();
</script>

<div class="matrix-wrap" class:compact>
  {#if labels}
    <div class="row-labels" aria-hidden="true">
      {#each matrix as _, r (r)}
        <span class="row-label" class:is-target={r === targetRow} class:is-source={r === sourceRow}>
          R{r + 1}
        </span>
      {/each}
    </div>
  {/if}
  <div class="matrix" class:compact>
    {#each matrix as row, r (r)}
      <div class="row">
        {#each row as val, c (c)}
          <span
            class="cell"
            class:pivot={leading[r] === c}
            class:target={r === targetRow}
            class:source={r === sourceRow}
          >
            {formulas ? formulas[r][c] : formatFrac(val)}
          </span>
        {/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .matrix-wrap {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .row-labels {
    display: flex;
    flex-direction: column;
    justify-content: space-around;
    gap: 0.35rem;
    font: 0.78rem ui-monospace, monospace;
    color: var(--muted);
  }
  .row-label {
    height: 1.9rem;
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 0.15rem;
  }
  .matrix-wrap.compact .row-label {
    height: 1.35rem;
    font-size: 0.7rem;
  }
  .row-label.is-target {
    color: var(--accent);
    font-weight: 600;
  }
  .row-label.is-source {
    color: #60a5fa;
    font-weight: 600;
  }
  .matrix {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.4rem 0.75rem;
    border-left: 2px solid var(--fg, #e6e8ec);
    border-right: 2px solid var(--fg, #e6e8ec);
    border-radius: 6px;
    font: 1.15rem/1 ui-monospace, monospace;
  }
  .matrix.compact {
    gap: 0.2rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.85rem;
    border-left-width: 1.5px;
    border-right-width: 1.5px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .matrix.compact .row {
    gap: 0.32rem;
  }
  .cell {
    min-width: 2.35rem;
    height: 1.9rem;
    padding: 0 0.35rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 5px;
    white-space: nowrap;
    transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
  }
  .matrix.compact .cell {
    min-width: 1.65rem;
    height: 1.35rem;
    padding: 0 0.2rem;
  }
  .cell.target {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent);
  }
  .cell.source {
    outline: 1.5px solid color-mix(in srgb, #60a5fa 70%, transparent);
  }
  .cell.pivot {
    border: 1.5px solid var(--warn);
    border-radius: 999px;
  }
</style>

<script lang="ts">
  import { formatFrac, isNeg, type Frac } from './math';
  import type { SimplexTableau } from './simplex';

  let {
    tableau,
    enterCol = -1,
    leaveRow = -1,
    ratios = null,
    compact = false,
  }: {
    tableau: SimplexTableau;
    enterCol?: number;
    leaveRow?: number;
    ratios?: (Frac | null)[] | null;
    compact?: boolean;
  } = $props();

  const rhsCol = $derived(tableau.vars + tableau.constraints);
</script>

<table class="tableau" class:compact>
  <thead>
    <tr>
      <th class="basis-col">Basis</th>
      {#each tableau.colNames as name, c (c)}
        <th
          class:rhs-head={c === rhsCol}
          class:enter-col={c === enterCol}
        >
          {name}
        </th>
      {/each}
      {#if ratios}
        <th class="ratio-head">Ratio</th>
      {/if}
    </tr>
  </thead>
  <tbody>
    {#each tableau.rows as row, r (r)}
      {@const isZ = r === tableau.constraints}
      <tr class:z-row={isZ} class:leave-row={!isZ && r === leaveRow}>
        <td class="basis-cell">
          {#if isZ}
            Z
          {:else}
            {tableau.colNames[tableau.basis[r]]}
            <span class="row-idx">R{r + 1}</span>
          {/if}
        </td>
        {#each row as val, c (c)}
          {@const isPivotCell = !isZ && r === leaveRow && c === enterCol}
          <td
            class:rhs-cell={c === rhsCol}
            class:enter-col={c === enterCol}
            class:pivot-cell={isPivotCell}
            class:neg-z={isZ && c < rhsCol && isNeg(val)}
          >
            {formatFrac(val)}
          </td>
        {/each}
        {#if ratios}
          <td class="ratio-cell" class:best-ratio={!isZ && r === leaveRow}>
            {#if isZ}
              —
            {:else if ratios[r] !== null}
              {formatFrac(ratios[r]!)}
            {:else}
              —
            {/if}
          </td>
        {/if}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .tableau {
    border-collapse: collapse;
    font: 0.95rem/1.25 ui-monospace, monospace;
    background: #101216;
    border: 1px solid #2e3340;
    border-radius: 6px;
    overflow: hidden;
  }
  .tableau.compact {
    font-size: 0.78rem;
  }
  th,
  td {
    padding: 0.38rem 0.6rem;
    text-align: center;
    border-bottom: 1px solid #222630;
    white-space: nowrap;
  }
  .tableau.compact th,
  .tableau.compact td {
    padding: 0.22rem 0.42rem;
  }
  thead th {
    color: var(--muted);
    font-weight: 600;
    border-bottom: 1.5px solid #353b4a;
  }
  .basis-col,
  .basis-cell {
    text-align: left;
    color: var(--muted);
    border-right: 1px solid #2e3340;
    font-weight: 600;
  }
  .row-idx {
    font-size: 0.72rem;
    font-weight: 400;
    opacity: 0.7;
    margin-left: 0.2rem;
  }
  .rhs-head,
  .rhs-cell {
    border-left: 1.5px solid #3a4152;
  }
  .ratio-head,
  .ratio-cell {
    border-left: 1px dashed #353b4a;
    color: var(--muted);
  }
  .z-row td {
    border-top: 1.5px solid #3a4152;
    border-bottom: none;
    font-weight: 600;
  }
  .enter-col {
    background: color-mix(in srgb, #60a5fa 14%, transparent);
  }
  .leave-row td {
    background: color-mix(in srgb, var(--accent) 14%, transparent);
  }
  .pivot-cell {
    outline: 2px solid #fbbf24;
    outline-offset: -2px;
    border-radius: 4px;
    color: #fbbf24;
    font-weight: 700;
    background: color-mix(in srgb, #fbbf24 18%, transparent) !important;
  }
  .neg-z {
    color: var(--wrong);
  }
  .best-ratio {
    color: #fbbf24;
    font-weight: 700;
  }
</style>

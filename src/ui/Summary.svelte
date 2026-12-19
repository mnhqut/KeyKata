<script lang="ts">
  import type { SessionSummary } from '../core/stats';
  import { attemptMs } from '../core/stats';

  let {
    summary,
    label,
    newBests,
    remindExport,
    onExport,
    onImport,
  }: {
    summary: SessionSummary;
    label: (itemId: string, text?: string) => string;
    newBests: string[];
    remindExport: boolean;
    onExport: () => void;
    onImport: (file: File) => void;
  } = $props();

  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
</script>

<section class="summary">
  <h2>Session done</h2>
  <p>
    {summary.count} exercises · {seconds(summary.totalMs)} · {Math.round(summary.cleanRate * 100)}% clean
  </p>

  {#if newBests.length}
    <h3>New personal bests</h3>
    <ul>
      {#each newBests as id (id)}<li>{label(id)}</li>{/each}
    </ul>
  {/if}

  <h3>Slowest</h3>
  <ul>
    {#each summary.slowest as a (a.tDone)}<li>{label(a.itemId, a.text)} — {seconds(attemptMs(a))}</li>{/each}
  </ul>

  {#if remindExport}
    <p class="reminder">Your progress lives only in this browser. Export a backup now and then.</p>
  {/if}
  <div class="data">
    <button onclick={onExport}>Export data</button>
    <label class="import">
      Import data
      <input
        type="file"
        accept="application/json"
        onchange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) onImport(file);
        }}
      />
    </label>
  </div>

  <p class="next">Enter starts the next session</p>
</section>

<style>
  .summary {
    display: grid;
    gap: 0.5rem;
  }
  h2,
  h3 {
    margin: 0.5rem 0 0;
  }
  h3 {
    font-size: 0.9rem;
    color: var(--muted);
  }
  ul {
    margin: 0;
    padding-left: 1.2rem;
  }
  .reminder {
    color: var(--accent);
  }
  .data {
    display: flex;
    gap: 0.5rem;
  }
  .import input {
    display: none;
  }
  .import {
    border: 1px solid var(--muted);
    border-radius: 6px;
    padding: 0.3rem 0.8rem;
    cursor: pointer;
  }
  .next {
    color: var(--muted);
  }
</style>

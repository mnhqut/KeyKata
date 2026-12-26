<script lang="ts">
  let { streak, solved, attempts }: { streak: number; solved: number; attempts: number } = $props();
</script>

{#if attempts > 0}
  <span title="Streak · Solved / Attempts">🔥 {streak} · {solved}/{attempts}</span>
{/if}

<style>
  span {
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.28rem 0.6rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--fg);
  }
</style>

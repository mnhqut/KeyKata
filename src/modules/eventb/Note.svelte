<script lang="ts">
  let { text }: { text: string | null } = $props();
</script>

<p>{text}</p>

<style>
  /* Two lines are reserved: notes come and go while the learner types. */
  p {
    margin: 0.75rem 0 0;
    min-height: 3em;
    line-height: 1.5;
    color: var(--muted);
    font-size: 0.95rem;
    overflow-wrap: anywhere;
  }
</style>

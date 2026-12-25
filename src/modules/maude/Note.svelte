<script lang="ts">
  let { text }: { text: string } = $props();
</script>

<p>{text}</p>

<style>
  p {
    margin: 0.75rem 0 0;
    color: var(--muted);
    font-size: 0.95rem;
  }
</style>

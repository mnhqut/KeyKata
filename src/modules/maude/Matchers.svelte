<script lang="ts">
  import { substitution, type Matcher } from './match';

  let { matchers }: { matchers: Matcher[] } = $props();
</script>

<ul>
  {#each matchers as matcher, i (i)}
    <li>{substitution(matcher)}</li>
  {/each}
</ul>

<style>
  ul {
    margin: 0 0 0.6rem;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 2rem;
    font: 1.05rem/1.5 ui-monospace, monospace;
  }
  li {
    overflow-wrap: anywhere;
  }
</style>

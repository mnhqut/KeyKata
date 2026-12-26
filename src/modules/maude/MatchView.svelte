<script lang="ts">
  import InputLine from '../../ui/InputLine.svelte';
  import { isAllFound, matchNote, type MatchState } from './match';
  import Matchers from './Matchers.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';

  let { state: match, demo }: { state: MatchState; demo: boolean } = $props();

  const solved = $derived(isAllFound(match));
  const note = $derived(matchNote(match));
  const example = $derived(
    Object.keys(match.matchers[0] ?? {})
      .map((name) => `${name} <- …`)
      .join(' ; '),
  );
</script>

{#if demo}
  <Prompt module={match.module} command="match {match.pattern} <=? {match.subject} .">
    Type every match, like <code>{example}</code>
  </Prompt>
{:else}
  <Matchers matchers={match.found.map((i) => match.matchers[i])} />
  <p class="count">{match.found.length} of {match.matchers.length} found</p>
  {#if !solved}
    <InputLine text={match.source} done={false} />
  {/if}
  {#if note}<Note text={note} />{/if}
{/if}

<style>
  .count {
    margin: 0 0 0.6rem;
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>

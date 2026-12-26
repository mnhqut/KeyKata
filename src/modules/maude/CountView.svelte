<script lang="ts">
  import InputLine from '../../ui/InputLine.svelte';
  import { isCounted, type MatchState } from './match';
  import Matchers from './Matchers.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';

  let { state: count, demo }: { state: MatchState; demo: boolean } = $props();

  const solved = $derived(isCounted(count));
</script>

{#if demo}
  <Prompt module={count.module} command="match {count.pattern} <=? {count.subject} .">
    How many matches does Maude find?
  </Prompt>
{:else}
  <InputLine text={count.source} done={solved} />
  {#if solved || count.missed !== null}
    <Note
      text={`${solved ? '' : `Not ${count.missed}. `}${count.matchers.length ? 'These are the matches:' : 'No match.'}`}
    />
    <div class="matches"><Matchers matchers={count.matchers} /></div>
  {/if}
{/if}

<style>
  .matches {
    margin-top: 0.4rem;
  }
</style>

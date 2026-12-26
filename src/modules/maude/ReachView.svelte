<script lang="ts">
  import Derivation from './Derivation.svelte';
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';
  import { isReached, isStuck, type ReachState } from './reach';

  let { state: reach, demo }: { state: ReachState; demo: boolean } = $props();

  const GLOSS: Record<string, string> = {
    '=>!': 'a final state: no rule applies to it',
    '=>*': 'any number of steps',
    '=>+': 'one step or more',
  };
  const solved = $derived(isReached(reach));
</script>

{#if demo}
  <Prompt module={reach.module} command="search {reach.start} {reach.arrow} {reach.goal} .">
    <code>{reach.arrow}</code> {GLOSS[reach.arrow]}. Type rule labels to get there
  </Prompt>
{:else}
  <Derivation start={reach.start} states={reach.graph.states} path={reach.path} done={solved} />
  {#if !solved}
    <InputLine text={reach.source} done={false} />
  {/if}
  {#if reach.refused}
    <Note
      text={reach.refused.known
        ? `[${reach.refused.label}] does not apply to this term.`
        : `No rule is called ${reach.refused.label}.`}
    />
  {/if}
  {#if isStuck(reach)}<Note text="No rule applies any more. Backspace goes back one step." />{/if}
{/if}

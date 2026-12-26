<script lang="ts">
  import Derivation from './Derivation.svelte';
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';
  import { isRewritten, rewriteNote, type RewriteState } from './rewrite';

  let { state: rewrite, demo }: { state: RewriteState; demo: boolean } = $props();

  const ASK = {
    steps: 'Type the next term, one step at a time',
    result: 'Type the result',
    rule: 'Which equation does Maude use first? Type its label',
  };
  const solved = $derived(isRewritten(rewrite));
  const note = $derived(rewriteNote(rewrite));
</script>

{#if demo}
  <Prompt module={rewrite.module} command="red {rewrite.term} .">{ASK[rewrite.kind]}</Prompt>
{:else}
  <Derivation
    start={rewrite.term}
    states={rewrite.graph?.states ?? []}
    path={rewrite.path}
    done={solved && rewrite.graph !== null}
  />
  {#if !(solved && rewrite.graph)}
    <InputLine text={rewrite.source} done={solved} />
  {/if}
  {#if note}<Note text={note} />{/if}
{/if}

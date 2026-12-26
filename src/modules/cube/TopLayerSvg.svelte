<script lang="ts">
  import { COLOR_HEX, getTopLayer, type CubeState } from './engine';

  let {
    cube,
    twoSided = false,
  }: {
    cube: CubeState;
    /** When true, hides Back and Left side strips for genuine 2-Sided PLL recognition. */
    twoSided?: boolean;
  } = $props();

  const layer = $derived(getTopLayer(cube));
  const CELL = 26;
  const GAP = 3;
  const PAD = 18;
</script>

<svg viewBox="0 0 124 124" class="top-svg" role="img" aria-label={twoSided ? '2-sided last layer view' : 'Top-down last layer view'}>
  <!-- 3x3 Top (U) stickers -->
  {#each layer.top as row, r (r)}
    {#each row as color, c (c)}
      <rect
        x={PAD + c * (CELL + GAP)}
        y={PAD + r * (CELL + GAP)}
        width={CELL}
        height={CELL}
        rx="4"
        fill={COLOR_HEX[color]}
        stroke="#0b0d12"
        stroke-width="1.2"
      />
    {/each}
  {/each}

  <!-- Front strip (bottom edge of top-down diagram) -->
  {#each layer.front as color, c (c)}
    <rect
      x={PAD + c * (CELL + GAP)}
      y={PAD + 3 * (CELL + GAP) + 1}
      width={CELL}
      height="8"
      rx="2.5"
      fill={COLOR_HEX[color]}
      stroke="#0b0d12"
      stroke-width="1"
    />
  {/each}

  <!-- Right strip (right edge; top-to-bottom = back-to-front so reverse of front-to-back) -->
  {#each [...layer.right].reverse() as color, r (r)}
    <rect
      x={PAD + 3 * (CELL + GAP) + 1}
      y={PAD + r * (CELL + GAP)}
      width="8"
      height={CELL}
      rx="2.5"
      fill={COLOR_HEX[color]}
      stroke="#0b0d12"
      stroke-width="1"
    />
  {/each}

  {#if !twoSided}
    <!-- Back strip (top edge) -->
    {#each layer.back as color, c (c)}
      <rect
        x={PAD + c * (CELL + GAP)}
        y={PAD - 10}
        width={CELL}
        height="8"
        rx="2.5"
        fill={COLOR_HEX[color]}
        stroke="#0b0d12"
        stroke-width="1"
      />
    {/each}

    <!-- Left strip (left edge) -->
    {#each layer.left as color, r (r)}
      <rect
        x={PAD - 10}
        y={PAD + r * (CELL + GAP)}
        width="8"
        height={CELL}
        rx="2.5"
        fill={COLOR_HEX[color]}
        stroke="#0b0d12"
        stroke-width="1"
      />
    {/each}
  {/if}
</svg>

<style>
  .top-svg {
    width: 112px;
    height: 112px;
    display: block;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 4px;
  }
</style>

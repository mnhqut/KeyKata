<script lang="ts">
  import {
    COLOR_HEX,
    cubieInFace,
    moveCssTransform,
    type CubeMove,
    type CubeState,
    type Cubie,
    type Face,
  } from './engine';

  const FACES: Face[] = ['U', 'D', 'F', 'B', 'R', 'L'];
  const STEP = 48; // px per cubie spacing

  let {
    cube,
    turningMove = null,
    turnActive = false,
    turnDurationMs = 280,
    lockCamera = false,
  }: {
    cube: CubeState;
    turningMove?: CubeMove | null;
    turnActive?: boolean;
    turnDurationMs?: number;
    lockCamera?: boolean;
  } = $props();

  // Default isometric camera: Top (U), Front (F), Right (R) all clearly visible.
  let rotX = $state(-28);
  let rotY = $state(-36);
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  $effect(() => {
    if (lockCamera) {
      rotX = -28;
      rotY = -36;
    }
  });

  function onPointerDown(e: PointerEvent) {
    if (lockCamera) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging || lockCamera) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    rotY += dx * 0.55;
    rotX = Math.max(-75, Math.min(75, rotX - dy * 0.55));
  }

  function onPointerUp() {
    dragging = false;
  }

  function resetCamera() {
    rotX = -28;
    rotY = -36;
  }

  const staticCubies = $derived(
    turningMove ? cube.filter((c) => !cubieInFace(c, turningMove.face)) : cube,
  );
  const turningCubies = $derived(
    turningMove ? cube.filter((c) => cubieInFace(c, turningMove.face)) : [],
  );

  const pivotTransform = $derived(
    turningMove && turnActive ? moveCssTransform(turningMove) : 'none',
  );

  function cubieTransform(c: Cubie): string {
    return `translate3d(${c.x * STEP}px, ${-c.y * STEP}px, ${c.z * STEP}px)`;
  }
</script>

<div
  class="scene"
  class:draggable={!lockCamera}
  role="img"
  aria-label="3D Rubik's Cube"
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={onPointerUp}
  onpointercancel={onPointerUp}
  ondblclick={resetCamera}
>
  <div class="camera" style={`transform: rotateX(${rotX}deg) rotateY(${rotY}deg);`}>
    {#each staticCubies as c (c.id)}
      <div class="cubie" style={`transform: ${cubieTransform(c)};`}>
        {#each FACES as f (f)}
          <div class={`face face-${f}`}>
            {#if c.stickers[f]}
              <div class="sticker" style={`background: ${COLOR_HEX[c.stickers[f]!]};`}></div>
            {/if}
          </div>
        {/each}
      </div>
    {/each}

    {#if turningMove}
      <div
        class="pivot"
        style={`transform: ${pivotTransform}; transition: ${turnActive ? `transform ${turnDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1)` : 'none'};`}
      >
        {#each turningCubies as c (c.id)}
          <div class="cubie" style={`transform: ${cubieTransform(c)};`}>
            {#each FACES as f (f)}
              <div class={`face face-${f}`}>
                {#if c.stickers[f]}
                  <div class="sticker" style={`background: ${COLOR_HEX[c.stickers[f]!]};`}></div>
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

{#if !lockCamera}
  <span class="orbit-hint">Drag to rotate view · double-click to reset</span>
{:else}
  <span class="orbit-hint">2-sided angle locked (Front + Right + Top)</span>
{/if}

<style>
  .scene {
    width: 230px;
    height: 230px;
    perspective: 720px;
    display: flex;
    align-items: center;
    justify-content: center;
    user-select: none;
    touch-action: none;
  }
  .scene.draggable {
    cursor: grab;
  }
  .scene.draggable:active {
    cursor: grabbing;
  }
  .camera,
  .pivot {
    position: relative;
    width: 0;
    height: 0;
    transform-style: preserve-3d;
  }
  .cubie {
    position: absolute;
    width: 46px;
    height: 46px;
    margin-left: -23px;
    margin-top: -23px;
    transform-style: preserve-3d;
  }
  .face {
    position: absolute;
    inset: 0;
    background: #101216;
    border-radius: 5px;
    padding: 3.5px;
    box-sizing: border-box;
    backface-visibility: hidden;
  }
  .sticker {
    width: 100%;
    height: 100%;
    border-radius: 4px;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.22);
  }
  .face-F {
    transform: translateZ(23px);
  }
  .face-B {
    transform: rotateY(180deg) translateZ(23px);
  }
  .face-R {
    transform: rotateY(90deg) translateZ(23px);
  }
  .face-L {
    transform: rotateY(-90deg) translateZ(23px);
  }
  .face-U {
    transform: rotateX(90deg) translateZ(23px);
  }
  .face-D {
    transform: rotateX(-90deg) translateZ(23px);
  }
  .orbit-hint {
    font-size: 0.72rem;
    color: var(--muted);
    margin-top: -0.25rem;
  }
</style>

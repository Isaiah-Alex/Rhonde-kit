<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import type { Preview } from '@rhonde-kit/core';

  const {
    preview,
    busy,
    create,
    back,
  }: {
    preview: Preview;
    busy: boolean;
    create: () => void;
    back: () => void;
  } = $props();

  const depth = $derived.by(() => {
    const levels = new SvelteMap<string, number>();
    for (const node of preview.nodes) {
      levels.set(node.key, node.parent ? (levels.get(node.parent) ?? 0) + 1 : 0);
    }
    return levels;
  });
</script>

<section aria-label="Plan preview">
  <h2>Preview</h2>
  <p>{preview.nodes.length} planned {preview.nodes.length === 1 ? 'layer' : 'layers'}</p>
  {#if preview.reused.length}
    <p>Reuses {preview.reused.join(', ')}.</p>
  {/if}
  {#each preview.warnings as warning (warning)}
    <p>{warning}</p>
  {/each}
  <ul class="layer-list">
    {#each preview.nodes as node (node.key)}
      <li style:--depth={Math.min(depth.get(node.key) ?? 0, 5)}>
        {node.name} <span>{node.type}</span>
      </li>
    {/each}
  </ul>
  <div class="actions sticky">
    <button type="button" onclick={back} disabled={busy}>Back</button>
    <button type="button" class="primary" onclick={create} disabled={busy}>Create in Figma</button>
  </div>
</section>

<style>
  .layer-list {
    list-style: none;
  }
  li {
    border-bottom: 1px solid var(--rk-border);
    padding: var(--rk-space-2);
    padding-inline-start: calc(var(--rk-space-2) * (var(--depth) + 1));
    overflow-wrap: anywhere;
  }
  span {
    color: var(--rk-muted);
    font-size: var(--rk-small);
  }
</style>

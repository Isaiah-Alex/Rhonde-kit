<script lang="ts">
  import type { RunRecord } from '@rhonde-kit/core';
  import { downloadJson } from '../services/clipboard';

  type Undo = { previewId: string; names: string[] };
  const {
    runs,
    undo,
    busy,
    previewUndo,
    confirm,
    cancel,
  }: {
    runs: RunRecord[];
    undo: Undo | undefined;
    busy: boolean;
    previewUndo: (id: string) => void;
    confirm: (id: string) => void;
    cancel: () => void;
  } = $props();
</script>

<section aria-label="Run history">
  <h2>Run history</h2>
  {#if undo}
    <p>Remove these generated layers?</p>
    <ul>
      {#each undo.names as name, index (index)}
        <li>{name}</li>
      {/each}
    </ul>
    <div class="actions">
      <button type="button" onclick={cancel} disabled={busy}>Cancel</button>
      <button type="button" class="primary" onclick={() => confirm(undo.previewId)} disabled={busy}
        >Remove layers</button
      >
    </div>
  {:else if runs.length}
    <button
      type="button"
      onclick={() => downloadJson('rhonde-run-log.json', JSON.stringify(runs, null, 2))}
    >
      Export run log
    </button>
    <ul>
      {#each runs as run (run.id)}
        <li>
          <time datetime={run.at}>{new Date(run.at).toLocaleString()}</time>
          <p>{run.status} · {run.nodeCount} layers</p>
          {#each run.warnings as warning (warning)}
            <p>{warning}</p>
          {/each}
          {#if run.createdIds.length}
            <button type="button" onclick={() => previewUndo(run.id)} disabled={busy}
              >Review undo</button
            >
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p>Generated layers and failed runs will appear here.</p>
  {/if}
</section>

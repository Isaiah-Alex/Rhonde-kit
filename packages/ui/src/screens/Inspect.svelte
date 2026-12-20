<script lang="ts">
  import type { Inspection, InspectionScope } from '@rhonde-kit/core';
  import { downloadJson } from '../services/clipboard';

  const {
    inspection,
    busy,
    inspect,
    copy,
  }: {
    inspection: Inspection | undefined;
    busy: boolean;
    inspect: (scope: InspectionScope) => void;
    copy: (text: string) => void;
  } = $props();
  let scope: InspectionScope = $state('selection');
  const json = $derived(inspection ? JSON.stringify(inspection, null, 2) : '');
</script>

<section aria-label="Figma inspection">
  <h2>Inspect Figma</h2>
  <label>
    Scope
    <select bind:value={scope} disabled={busy}>
      <option value="selection">Selected layers</option>
      <option value="page">Current page</option>
      <option value="design-system">Design system</option>
    </select>
  </label>
  <button type="button" class="primary" onclick={() => inspect(scope)} disabled={busy}
    >Inspect</button
  >
  {#if inspection}
    <p>{inspection.layers.length} layers and {inspection.resources.length} resources.</p>
    {#if inspection.truncated}
      <p>The inspection reached its size limit. Use a smaller scope for more detail.</p>
    {/if}
    <label>
      Inspection JSON
      <textarea rows="9" readonly value={json}></textarea>
    </label>
    <div class="actions">
      <button type="button" onclick={() => copy(json)}>Copy JSON</button>
      <button type="button" onclick={() => downloadJson('rhonde-inspection.json', json)}
        >Download</button
      >
    </div>
  {/if}
</section>

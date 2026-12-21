<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    DiagnosticLog,
    unexpected,
    buildPrompt,
    buildRepairPrompt,
    extractJson,
    validatePlan,
  } from '@rhonde-kit/core';
  import type {
    Diagnostic,
    Inspection,
    InspectionScope,
    Preview as PlanPreview,
    RunRecord,
    ValidationError,
  } from '@rhonde-kit/core';
  import { PluginBridge } from './services/bridge';
  import { copyText } from './services/clipboard';
  import Create from './screens/Create.svelte';
  import History from './screens/History.svelte';
  import Inspect from './screens/Inspect.svelte';
  import Preview from './screens/Preview.svelte';

  const tabs = ['Create', 'Inspect', 'History'] as const;
  type Tab = (typeof tabs)[number];
  let tab: Tab = $state('Create');
  let reply = $state('');
  let brief = $state('');
  let minimal = $state(true);
  let scope: InspectionScope = $state('page');
  let prompt = $state('');
  let repair = $state('');
  let issues: ValidationError[] = $state([]);
  let preview: PlanPreview | undefined = $state();
  let inspection: Inspection | undefined = $state();
  let runs: RunRecord[] = $state([]);
  let undo: { previewId: string; names: string[] } | undefined = $state();
  let status = $state('');
  let failed = $state(false);
  let busy = $state(false);
  let revision = 0;
  let generation = 0;
  let copyGeneration = 0;
  const diagnostics = new DiagnosticLog();
  let debugFeedback = $state('');
  let debugFallback = $state('');

  function tell(message: string, error = false): void {
    copyGeneration++;
    debugFeedback = '';
    debugFallback = '';
    status = message;
    failed = error;
  }

  function invalidate(): void {
    revision++;
    if (preview || undo) tell('The Figma context changed. Review your changes again.');
    preview = undefined;
    undo = undefined;
  }

  function report(event: Diagnostic, global = false): void {
    diagnostics.record(event);
    if (global) {
      generation++;
      busy = false;
      preview = undefined;
      undo = undefined;
      tell('An unexpected error occurred. Check the canvas and run history before retrying.', true);
    }
  }

  function onError(event: ErrorEvent): void {
    event.preventDefault();
    report(unexpected('ui', event.error), true);
  }
  function onRejection(event: PromiseRejectionEvent): void {
    event.preventDefault();
    report(unexpected('ui', event.reason), true);
  }
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  const bridge = new PluginBridge(invalidate, report);
  onDestroy(() => {
    generation++;
    copyGeneration++;
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
    bridge.dispose();
  });

  async function work(
    message: string,
    action: (current: () => boolean) => Promise<void>,
  ): Promise<void> {
    if (busy) return;
    const attempt = ++generation;
    const current = () => attempt === generation;
    busy = true;
    tell(message);
    try {
      await action(current);
    } catch (error) {
      if (current()) report(unexpected('ui', error), true);
    } finally {
      if (current()) busy = false;
    }
  }

  async function inspect(scope: InspectionScope, forPrompt = false): Promise<void> {
    await work('Reading Figma…', async (current) => {
      const expected = revision;
      const response = await bridge.request({ type: 'inspect', scope });
      if (!current()) return;
      if (!response.ok) return tell(response.error.message, true);
      if (response.value.type !== 'inspection')
        return tell('Figma returned an unexpected result.', true);
      if (expected !== revision) return tell('The Figma context changed. Inspect again.');
      inspection = response.value.inspection;
      if (!forPrompt) return tell('Inspection ready.');
      const result = buildPrompt(brief, inspection, { minimal });
      if (!result.ok) {
        report({ stage: 'inspect', code: result.error.code });
        return tell(result.error.message, true);
      }
      prompt = result.value;
      tell('Prompt ready to copy.');
    });
  }

  async function copy(text: string, debug = false): Promise<void> {
    if (busy) return;
    const attempt = ++copyGeneration;
    let copied = false;
    try {
      copied = await copyText(text);
    } catch (error) {
      if (attempt === copyGeneration) report(unexpected('copy', error));
    }
    if (attempt !== copyGeneration) return;
    if (!copied) report({ stage: 'copy', code: 'COPY_FAILED' });
    if (debug) {
      debugFeedback = copied
        ? 'Debug info copied.'
        : 'Select the debug info below and copy it manually.';
      debugFallback = copied ? '' : text;
      return;
    }
    tell(
      copied ? 'Copied to clipboard.' : 'Select the text and copy it with your keyboard.',
      !copied,
    );
  }

  function back(): void {
    generation++;
    busy = false;
    preview = undefined;
    tell('');
  }

  function changeReply(value: string): void {
    back();
    reply = value;
    issues = [];
    repair = '';
    revision++;
  }

  async function check(): Promise<void> {
    await work('Checking the plan…', async (current) => {
      preview = undefined;
      repair = '';
      issues = [];
      const extracted = extractJson(reply);
      if (!extracted.ok) {
        report({ stage: 'extract', code: extracted.error.code });
        repair = buildRepairPrompt([
          { code: extracted.error.code, path: '', message: extracted.error.message },
        ]);
        return tell(extracted.error.message, true);
      }
      const plan = validatePlan(extracted.value);
      if (!plan.ok) {
        report({ stage: 'validate', code: 'INVALID_PLAN' });
        issues = plan.error;
        repair = buildRepairPrompt(plan.error);
        return tell('Review the plan errors below.', true);
      }
      const expected = revision;
      const response = await bridge.request({ type: 'prepare', plan: extracted.value });
      if (!current()) return;
      if (!response.ok) return tell(response.error.message, true);
      if (response.value.type !== 'preview')
        return tell('Figma returned an unexpected result.', true);
      if (expected !== revision) return tell('The Figma context changed. Check the plan again.');
      preview = response.value;
      tell('Review the plan before creating layers.');
    });
  }

  function move(tabName: Tab): void {
    tab = tabName;
    tell('');
    if (tabName === 'History') void work('Loading run history…', refreshHistory);
  }

  async function refreshHistory(current: () => boolean): Promise<void> {
    const response = await bridge.request({ type: 'history' });
    if (!current()) return;
    if (!response.ok) tell(response.error.message, true);
    else if (response.value.type === 'history') {
      runs = response.value.runs;
      tell('');
    }
  }

  async function create(previewId: string): Promise<void> {
    await work('Creating layers…', async (current) => {
      const response = await bridge.request({ type: 'render', previewId }, (count, total) => {
        if (current()) tell(`Created ${count} of ${total} planned layers…`);
      });
      if (!current()) return;
      preview = undefined;
      if (!response.ok) return tell(response.error.message, true);
      if (response.value.type !== 'run') return tell('Figma returned an unexpected result.', true);
      const { run } = response.value;
      runs = [run, ...runs.filter((item) => item.id !== run.id)];
      const count = `Created ${run.nodeCount} ${run.nodeCount === 1 ? 'layer' : 'layers'} in Figma.`;
      tell([count, ...run.warnings].join(' '));
    });
  }

  async function showUndo(runId: string): Promise<void> {
    await work('Checking generated layers…', async (current) => {
      const expected = revision;
      const response = await bridge.request({ type: 'preview-undo', runId });
      if (!current()) return;
      if (!response.ok) return tell(response.error.message, true);
      if (response.value.type !== 'undo-preview' || expected !== revision)
        return tell('Review the undo again.');
      undo = response.value;
      tell('');
    });
  }

  async function confirmUndo(previewId: string): Promise<void> {
    await work('Removing approved layers…', async (current) => {
      const response = await bridge.request({ type: 'undo', previewId });
      if (!current()) return;
      undo = undefined;
      if (!response.ok) return tell(response.error.message, true);
      if (response.value.type !== 'run') return tell('Figma returned an unexpected result.', true);
      const { run } = response.value;
      runs = runs.map((item) => (item.id === run.id ? run : item));
      tell(
        run.status === 'undone'
          ? 'Generated layers removed.'
          : 'Eligible layers removed. See the run log for details.',
      );
    });
  }
</script>

<main>
  <nav aria-label="Rhonde Kit">
    {#each tabs as item (item)}
      <button
        type="button"
        aria-current={tab === item ? 'page' : undefined}
        disabled={busy}
        onclick={() => move(item)}
      >
        {item}
      </button>
    {/each}
  </nav>
  {#if failed}
    <div class="status failed" role="alert">
      <p>{status}</p>
      <button type="button" onclick={() => void copy(diagnostics.export(), true)}
        >Copy debug info</button
      >
      {#if debugFeedback}<p>{debugFeedback}</p>{/if}
      {#if debugFallback}<textarea aria-label="Debug info" readonly value={debugFallback} rows="4"
        ></textarea>{/if}
    </div>
  {:else}
    <div class="status" role="status">{status}</div>
  {/if}

  {#if tab === 'Create'}
    {#if preview}
      <Preview {preview} {busy} create={() => preview && void create(preview.previewId)} {back} />
    {:else}
      <Create
        bind:brief
        bind:scope
        bind:minimal
        {prompt}
        {reply}
        {repair}
        {issues}
        {busy}
        prepare={() => void inspect(scope, true)}
        check={() => void check()}
        copy={(text: string) => void copy(text)}
        {changeReply}
      />
    {/if}
  {:else if tab === 'Inspect'}
    <Inspect
      {inspection}
      {busy}
      inspect={(selected: InspectionScope) => void inspect(selected)}
      copy={(text: string) => void copy(text)}
    />
  {:else}
    <History
      {runs}
      {undo}
      {busy}
      previewUndo={(id: string) => void showUndo(id)}
      confirm={(id: string) => void confirmUndo(id)}
      cancel={() => {
        undo = undefined;
      }}
    />
  {/if}
</main>

<style>
  main {
    padding: var(--rk-space-4);
  }
  nav {
    display: flex;
    gap: var(--rk-space-2);
  }
  nav button {
    flex: 1;
  }
  nav [aria-current] {
    border-color: var(--rk-accent);
  }
  .status {
    margin-top: var(--rk-space-2);
    overflow-wrap: anywhere;
  }
  .status.failed p {
    white-space: pre-line;
  }
  .status.failed {
    display: grid;
    gap: var(--rk-space-2);
    border: 1px solid var(--rk-danger);
    border-radius: var(--rk-radius);
    padding: var(--rk-space-2);
    color: var(--rk-danger);
  }
</style>

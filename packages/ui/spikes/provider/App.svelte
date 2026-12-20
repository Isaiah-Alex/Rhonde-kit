<script lang="ts">
  import { onDestroy } from 'svelte';
  import { spikeProviders } from './providers';
  import type { SpikeProviderId } from './providers';
  import { runSpike } from './request';
  import type { SpikeResult } from './request';

  const { providerId }: { providerId: SpikeProviderId } = $props();
  const provider = $derived(spikeProviders[providerId]);
  let status = $state('');
  let pending = $state(false);
  let controller: AbortController | undefined;

  function describe(result: SpikeResult): string {
    if ('status' in result) return `HTTP ${result.status} (${result.outcome}).`;
    if (result.outcome === 'network') {
      return 'Request blocked or unreachable. Check the Figma developer console for CSP or CORS errors.';
    }
    return result.outcome === 'timeout' ? 'The request timed out.' : 'The request was cancelled.';
  }

  async function send(key: string): Promise<void> {
    if (pending) return;
    controller = new AbortController();
    pending = true;
    status = 'Sending one test request…';
    try {
      status = describe(await runSpike(providerId, key, controller.signal));
    } catch {
      status = 'The test could not start.';
    } finally {
      controller = undefined;
      pending = false;
    }
  }

  function cancel(): void {
    controller?.abort();
  }

  onDestroy(cancel);
</script>

<main>
  <h1>{provider.label} connection test</h1>
  <p>Send “Reply with OK.” to {new URL(provider.endpoint).hostname} using {provider.model}.</p>
  <p>{provider.costNote}</p>

  <form
    onsubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const key = new FormData(form).get('key');
      form.reset();
      if (typeof key === 'string' && key.trim()) void send(key.trim());
    }}
  >
    <label>
      API key for this test
      <input type="password" name="key" autocomplete="off" required disabled={pending} />
    </label>
    <button type="submit" disabled={pending}>Send test request</button>
    {#if pending}
      <button type="button" onclick={cancel}>Cancel</button>
    {/if}
  </form>
  <p role="status">{status}</p>
</main>

<style>
  main {
    padding: var(--rk-space-4);
  }

  h1 {
    font-size: var(--rk-title);
    margin-top: 0;
  }

  form,
  label {
    display: grid;
    gap: var(--rk-space-2);
  }

  input,
  button {
    font: inherit;
    border: 1px solid var(--rk-border);
    border-radius: var(--rk-radius);
    padding: var(--rk-space-2);
  }

  input {
    background: var(--rk-bg);
    color: var(--rk-text);
  }

  button {
    background: var(--rk-accent);
    color: var(--rk-on-accent);
  }

  :is(input, button):focus-visible {
    outline: 2px solid var(--rk-focus);
    outline-offset: 1px;
  }

  :is(input, button):disabled {
    opacity: 0.6;
  }
</style>

<script lang="ts">
  import { maxReplyLength } from '@rhonde-kit/core';
  import type { InspectionScope, ValidationError } from '@rhonde-kit/core';

  let {
    brief = $bindable(),
    scope = $bindable(),
    minimal = $bindable(),
    prompt,
    reply,
    repair,
    issues,
    busy,
    prepare,
    check,
    copy,
    changeReply,
  }: {
    brief: string;
    scope: InspectionScope;
    minimal: boolean;
    prompt: string;
    reply: string;
    repair: string;
    issues: ValidationError[];
    busy: boolean;
    prepare: () => void;
    check: () => void;
    copy: (text: string) => void;
    changeReply: (value: string) => void;
  } = $props();
</script>

<section aria-label="Copy and paste plan">
  <details>
    <summary>Prepare a prompt for a chat app</summary>
    <label>Design request<textarea rows="3" bind:value={brief} disabled={busy}></textarea></label>
    <label>
      Figma context
      <select bind:value={scope} disabled={busy}>
        <option value="page">Current page</option>
        <option value="selection">Selected layers</option>
        <option value="design-system">Design system</option>
      </select>
    </label>
    <label class="checkbox"
      ><input type="checkbox" bind:checked={minimal} disabled={busy} /> Structure only</label
    >
    <button type="button" onclick={prepare} disabled={busy || !brief.trim()}>Prepare prompt</button>
    {#if prompt}
      <label>Prompt<textarea readonly value={prompt} rows="4"></textarea></label>
      <button type="button" onclick={() => copy(prompt)}>Copy prompt</button>
    {/if}
  </details>
  <label>
    Paste a JSON plan or AI reply
    <textarea
      rows="10"
      spellcheck="false"
      maxlength={maxReplyLength}
      value={reply}
      oninput={(event) => changeReply(event.currentTarget.value)}
      disabled={busy}
      placeholder={'{"version":1,"nodes":[…]}'}></textarea>
  </label>
  {#if issues.length}
    <ul class="errors">
      {#each issues as issue, index (index)}
        <li><code>{issue.path || '/'}</code> {issue.message}</li>
      {/each}
    </ul>
  {/if}
  {#if repair}
    <details>
      <summary>Fix request</summary>
      <label>Message for your chat app<textarea readonly value={repair} rows="3"></textarea></label>
      <button type="button" onclick={() => copy(repair)}>Copy fix request</button>
    </details>
  {/if}
  <button type="button" class="primary" onclick={check} disabled={busy || !reply.trim()}
    >Check plan</button
  >
</section>

<style>
  details {
    border: 1px solid var(--rk-border);
    padding: var(--rk-space-2);
    border-radius: var(--rk-radius);
  }
  summary {
    cursor: pointer;
  }
  details label {
    margin-top: var(--rk-space-2);
  }
  .checkbox {
    display: flex;
    align-items: center;
    gap: var(--rk-space-2);
  }
  .errors {
    color: var(--rk-danger);
    overflow-wrap: anywhere;
  }
</style>

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkBoundaries } from './check-boundaries.mjs';

let workspace;
beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), 'rhonde-boundaries-'));
});

afterEach(() => {
  rmSync(workspace, { recursive: true });
});

function addFile(path, source) {
  const file = join(workspace, 'packages', path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, source);
}

test('allows documented workspace imports and imports inside a workspace', () => {
  addFile('ui/src/services/ui.ts', "import '@rhonde-kit/core'; import '@rhonde-kit/providers';");
  addFile('plugin/src/main.ts', "import '@rhonde-kit/core'; import './inspect/selection';");
  addFile('providers/src/index.ts', "export * from '@rhonde-kit/core';");
  expect(checkBoundaries(workspace)).toEqual([]);
});

test('rejects forbidden types, re-exports, dynamic imports and cross-workspace paths', () => {
  addFile('core/src/index.ts', "type Client = import('@rhonde-kit/providers').Client;");
  addFile('plugin/src/main.ts', "export * from '@rhonde-kit/ui'; import('../../core/src/index');");
  addFile('ui/src/main.ts', 'import(computed);');
  expect(checkBoundaries(workspace)).toEqual([
    expect.stringContaining('core cannot import @rhonde-kit/providers'),
    expect.stringContaining('plugin cannot import @rhonde-kit/ui'),
    expect.stringContaining('Use package names across workspace boundaries'),
    expect.stringContaining('Use a literal module specifier'),
  ]);
});

test('checks Svelte instance scripts, module scripts and template expressions', () => {
  addFile(
    'ui/src/App.svelte',
    `<script module>import '@rhonde-kit/plugin';</script>
<script lang="ts">import type { App } from '@rhonde-kit/plugin';</script>
{#await import('@rhonde-kit/plugin')}Loading{/await}`,
  );
  expect(checkBoundaries(workspace)).toEqual([
    expect.stringMatching(/App\.svelte:2 .*ui cannot import/),
    expect.stringMatching(/App\.svelte:1 .*ui cannot import/),
    expect.stringMatching(/App\.svelte:3 .*ui cannot import/),
  ]);
});

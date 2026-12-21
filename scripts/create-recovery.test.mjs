import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { runInNewContext } from 'node:vm';
import * as core from '@rhonde-kit/core';
import { expect, test, vi } from 'vitest';

// Exercise the actual component handlers without a DOM. Figma verifies the rendered controls.
const source = readFileSync(new URL('../packages/ui/src/App.svelte', import.meta.url), 'utf8');
const script = source.split('</script>')[0].split('<script lang="ts">')[1];
const { code } = transformSync(
  script +
    '\n;({changeReply, check, copy, create, back, debug:()=>diagnostics.export(), snapshot: () => ({status, failed, busy, preview})})',
  { loader: 'ts', format: 'cjs' },
);
const valid = readFileSync(
  new URL('../tests/fixtures/plans/valid-basic-nodes.json', import.meta.url),
  'utf8',
);
const prepared = {
  ok: true,
  value: { type: 'preview', previewId: 'preview-1', nodes: [], warnings: [], reused: [] },
};

function harness() {
  const request = vi.fn().mockResolvedValue(prepared);
  let finishCopy;
  const modules = {
    svelte: { onDestroy() {} },
    '@rhonde-kit/core': core,
    './services/clipboard': {
      copyText: () =>
        new Promise((resolve) => {
          finishCopy = resolve;
        }),
    },
    './services/bridge': {
      PluginBridge: class {
        request = request;
      },
    },
  };
  const listeners = {};
  const app = runInNewContext(code, {
    require: (id) => modules[id],
    $state: (value) => value,
    window: {
      addEventListener(name, handler) {
        listeners[name] = handler;
      },
    },
  });
  return { app, listeners, request, finishCopy: () => finishCopy(true) };
}

test('an old copy cannot erase a newer preflight failure', async () => {
  const { app, request, finishCopy } = harness();
  const copying = app.copy('sample');
  app.changeReply(valid);
  request.mockResolvedValueOnce(core.err(core.appError('MISSING_FONT', 'Font unavailable.')));
  await app.check();
  const before = app.snapshot();
  expect(before.failed).toBe(true);
  finishCopy();
  await copying;
  expect(app.snapshot()).toEqual(before);
});

test.each([1, 3])('a valid paste works after %i invalid replies', async (count) => {
  const { app } = harness();
  for (let i = 0; i < count; i++) {
    app.changeReply('{');
    await app.check();
    expect(app.snapshot()).toMatchObject({ busy: false, failed: true });
  }
  app.changeReply(valid);
  await app.check();
  expect(app.snapshot().preview).toEqual(prepared.value);
});

test('a render failure permits another paste', async () => {
  const { app, request } = harness();
  app.changeReply(valid);
  await app.check();
  request.mockResolvedValueOnce(core.err(core.appError('RENDER_FAILED', 'Render failed.')));
  await app.create('preview-1');
  expect(app.snapshot()).toMatchObject({ busy: false, failed: true, preview: undefined });
  app.changeReply(valid);
  await app.check();
  expect(app.snapshot().preview).toEqual(prepared.value);
});

test('cancel and repaste ignore stale preflight results and cleanup', async () => {
  const { app, request } = harness();
  let first, second;
  request
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          first = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          second = resolve;
        }),
    );
  app.changeReply(valid);
  const pending = app.check();
  app.back();
  app.changeReply(valid);
  const latest = app.check();
  first(core.err(core.appError('STALE_PREVIEW', 'Old result')));
  await pending;
  expect(app.snapshot()).toMatchObject({ busy: true, failed: false, preview: undefined });
  second(prepared);
  await latest;
  expect(app.snapshot().preview).toEqual(prepared.value);
});

test.each(['error', 'unhandledrejection'])(
  'handles %s without exposing outside messages',
  async (name) => {
    const { app, listeners } = harness();
    const error = new TypeError('private reply');
    listeners[name]({ error, reason: error, preventDefault() {} });
    expect(app.snapshot()).toMatchObject({ failed: true, busy: false });
    expect(app.debug()).toContain('TypeError');
    expect(app.debug() + app.snapshot().status).not.toContain('private');
    app.changeReply(valid);
    await app.check();
    expect(app.snapshot().preview).toEqual(prepared.value);
  },
);

test('a late render cannot replace a newer error with progress or success', async () => {
  const { app, request, listeners } = harness();
  let finish, progress;
  request.mockImplementationOnce(
    (_, report) =>
      new Promise((resolve) => {
        finish = resolve;
        progress = report;
      }),
  );
  const rendering = app.create('preview-1');
  listeners.error({ error: new Error('private'), preventDefault() {} });
  const before = app.snapshot();
  progress(1, 1);
  finish({ ok: true, value: { type: 'run', run: { id: '1', nodeCount: 1, warnings: [] } } });
  await rendering;
  expect(app.snapshot()).toEqual(before);
});

test('copying debug info preserves the error and excludes validation content', async () => {
  const { app, finishCopy } = harness();
  app.changeReply('{"version":1,"nodes":[],"private field":"private reply"}');
  await app.check();
  const before = app.snapshot();
  expect(before.failed).toBe(true);
  expect(JSON.parse(app.debug())).toEqual([{ stage: 'validate', code: 'INVALID_PLAN' }]);
  const copying = app.copy(app.debug(), true);
  finishCopy();
  await copying;
  expect(app.snapshot()).toEqual(before);
});

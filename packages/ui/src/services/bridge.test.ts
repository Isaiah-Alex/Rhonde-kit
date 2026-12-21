import { afterEach, expect, test, vi } from 'vitest';
import { PluginBridge } from './bridge';

type IncomingMessage = { source: object | null; origin: string; data: unknown };

function harness(report = vi.fn()) {
  let receive: ((event: IncomingMessage) => void) | undefined;
  const postMessage = vi.fn();
  const onContextChanged = vi.fn();
  const parent = { postMessage };
  const editor = {};
  vi.stubGlobal('window', {
    parent,
    top: editor,
    addEventListener: (_type: string, listener: (event: IncomingMessage) => void) => {
      receive = listener;
    },
    removeEventListener: vi.fn(),
    setTimeout,
    clearTimeout,
  });
  const bridge = new PluginBridge(onContextChanged, report);
  function deliver(source: object | null, origin: string, pluginMessage: unknown): void {
    receive?.({ source, origin, data: { pluginMessage } });
  }
  return { bridge, parent, editor, deliver, postMessage, onContextChanged };
}

afterEach(() => vi.unstubAllGlobals());

test('resolves a request from the top-level Figma Desktop editor', async () => {
  const { bridge, editor, deliver, postMessage } = harness();
  const reply = bridge.request({ type: 'history' });
  expect(postMessage).toHaveBeenCalledWith({ pluginMessage: { id: 'ui-1', type: 'history' } }, '*');
  const result = { ok: true, value: { type: 'history', runs: [] } };
  deliver(editor, 'https://www.figma.com', { kind: 'reply', id: 'ui-1', result });
  bridge.dispose();
  await expect(reply).resolves.toEqual(result);
});

test('ignores unrelated windows and origins and accepts a direct parent message', () => {
  const { bridge, parent, editor, deliver, onContextChanged } = harness();
  const message = { kind: 'context-changed' };
  deliver({}, 'https://www.figma.com', message);
  deliver(editor, 'https://example.com', message);
  deliver(null, 'https://www.figma.com', message);
  expect(onContextChanged).not.toHaveBeenCalled();
  deliver(parent, 'null', message);
  expect(onContextChanged).toHaveBeenCalledOnce();
  bridge.dispose();
});

test('ignores late diagnostics and progress after timeout', async () => {
  vi.useFakeTimers();
  try {
    const report = vi.fn();
    const { bridge, parent, deliver } = harness(report);
    const progress = vi.fn();
    const pending = bridge.request({ type: 'render', previewId: 'preview-1' }, progress);
    const event = { stage: 'render', code: 'UNEXPECTED', requestId: 'ui-1' };
    deliver(parent, 'null', { kind: 'diagnostic', event });
    expect(report).toHaveBeenCalledWith(event, false);
    vi.advanceTimersByTime(60000);
    await expect(pending).resolves.toMatchObject({ ok: false, error: { code: 'DISCONNECTED' } });
    expect(report).toHaveBeenLastCalledWith(
      { stage: 'render', code: 'DISCONNECTED', durationMs: 60000, requestId: 'ui-1' },
      false,
    );
    deliver(parent, 'null', { kind: 'diagnostic', event });
    deliver(parent, 'null', { kind: 'progress', id: 'ui-1', completed: 1, total: 1 });
    expect(report).toHaveBeenCalledTimes(2);
    expect(progress).not.toHaveBeenCalled();
    bridge.dispose();
  } finally {
    vi.useRealTimers();
  }
});

test('a font name reaches the banner but stays out of diagnostic events', async () => {
  const report = vi.fn();
  const { bridge, parent, deliver } = harness(report);
  const pending = bridge.request({ type: 'prepare', plan: {} });
  const error = { code: 'MISSING_FONT', message: 'Figma could not load Sample Sans Bold.' };
  deliver(parent, 'null', { kind: 'reply', id: 'ui-1', result: { ok: false, error } });
  await expect(pending).resolves.toEqual({ ok: false, error });
  expect(report).toHaveBeenCalledOnce();
  expect(JSON.stringify(report.mock.calls)).not.toContain('Sample Sans');
  bridge.dispose();
});

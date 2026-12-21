import { afterEach, expect, test, vi } from 'vitest';
import { PluginBridge } from './bridge';

type IncomingMessage = { source: object | null; origin: string; data: unknown };

function harness() {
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
  const bridge = new PluginBridge(onContextChanged);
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

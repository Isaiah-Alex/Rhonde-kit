import { createContext, runInContext } from 'node:vm';
import { expect, test, vi } from 'vitest';
import { buildSandbox } from './build.mjs';

test('the single-file sandbox launches and validates a request with code generation disabled', async () => {
  const code = await buildSandbox();
  const showUI = vi.fn();
  const messages = [];
  const figma = {
    showUI,
    on: vi.fn(),
    ui: { postMessage: (message) => messages.push(message) },
  };
  const context = createContext(
    { figma, __html__: '<html></html>' },
    { codeGeneration: { strings: false, wasm: false } },
  );
  runInContext(code, context);
  expect(showUI).toHaveBeenCalledWith(
    '<html></html>',
    expect.objectContaining({ themeColors: true }),
  );
  runInContext(
    `figma.ui.onmessage({ id: 'test', type: 'prepare', plan: { version: 2 } })`,
    context,
  );
  await vi.waitFor(() => {
    expect(messages).toContainEqual({
      kind: 'reply',
      id: 'test',
      result: {
        ok: false,
        error: {
          code: 'INVALID_PLAN',
          message: 'This plan did not pass validation. Check it again in Create.',
        },
      },
    });
  });
});

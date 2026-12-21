import { expect, test } from 'vitest';
import { DiagnosticLog, unexpected } from './diagnostics';
import { readPluginMessage } from './messages/protocol';

test('diagnostics discard arbitrary names, messages, paths, URLs and unknown fields', () => {
  const log = new DiagnosticLog();
  const event = unexpected('plugin', {
    name: 'private layer',
    message: 'private prompt',
    stack:
      'Error: private reply\n    at private (/private/path/router.ts:12:2)\n    at https://example.invalid/private.js:11:1',
  });
  log.record(event);
  expect(JSON.parse(log.export())).toEqual([
    { stage: 'plugin', code: 'UNEXPECTED', name: 'Unknown', locations: ['router.ts:12'] },
  ]);
  for (const extra of [
    { message: 'private credential' },
    { requestId: 'private' },
    { locations: ['private.ts:1'] },
    { stage: 'private' },
  ]) {
    expect(
      readPluginMessage({ kind: 'diagnostic', event: { ...event, ...extra } }),
    ).toBeUndefined();
  }
  expect(
    unexpected('ui', {
      get name() {
        throw new Error('private');
      },
    }),
  ).toEqual({ stage: 'ui', code: 'UNEXPECTED', name: 'Unknown' });
});

test('debug history retains only the last 30 events in this session', () => {
  const log = new DiagnosticLog();
  for (let i = 0; i < 31; i++)
    log.record({ stage: 'render', code: 'RENDER_FAILED', requestId: `ui-${i}` });
  expect(JSON.parse(log.export())).toHaveLength(30);
  expect(log.export()).not.toContain('ui-0');
  expect(new DiagnosticLog().export()).toBe('[]');
});

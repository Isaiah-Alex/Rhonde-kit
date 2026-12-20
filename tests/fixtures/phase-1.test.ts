import { readFileSync } from 'node:fs';
import { buildPrompt, extractJson, readUiRequest, validatePlan } from '@rhonde-kit/core';
import { expect, test } from 'vitest';

function fixture(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8');
}

test.each([
  ['valid-basic-nodes.json', true],
  ['valid-existing-resources.json', true],
  ['invalid-version.json', false],
  ['invalid-duplicate-key.json', false],
])('validates fixture %s', (name, expected) => {
  const json: unknown = JSON.parse(fixture(`./plans/${name}`));
  expect(validatePlan(json).ok).toBe(expected);
});

test.each([
  ['fenced.txt', true],
  ['truncated.txt', false],
  ['ambiguous.txt', false],
])('extracts the intended outcome from %s', (name, expected) => {
  const result = extractJson(fixture(`./replies/${name}`));
  expect(result.ok).toBe(expected);
  if (result.ok) expect(validatePlan(result.value).ok).toBe(true);
});

test('checks the message envelope before parsing a plan', () => {
  expect(readUiRequest({ type: 'render', id: '1' })).toBeUndefined();
  expect(readUiRequest({ type: 'render', id: '1', previewId: '2', extra: true })).toBeUndefined();
  expect(readUiRequest({ type: 'inspect', id: '1', scope: 'selection' })).toBeDefined();
});

test('keeps inspection details out of a structure-only prompt', () => {
  const built = buildPrompt('Show system status', {
    pageId: '1',
    scope: 'selection',
    truncated: false,
    resources: [],
    layers: [
      {
        id: '2',
        name: 'Status label',
        type: 'TEXT',
        parentId: null,
        details: { text: 'sample text' },
      },
    ],
  });
  expect(built.ok).toBe(true);
  if (built.ok) {
    expect(built.value).toContain('Status label');
    expect(built.value).not.toContain('sample text');
    expect(built.value).toContain('PLAN SCHEMA');
    expect(Buffer.byteLength(built.value)).toBeLessThanOrEqual(24_000);
  }
});

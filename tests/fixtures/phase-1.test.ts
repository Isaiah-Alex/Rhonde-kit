import { readFileSync } from 'node:fs';
import {
  buildPrompt,
  buildRepairPrompt,
  extractJson,
  readUiRequest,
  validatePlan,
} from '@rhonde-kit/core';
import { expect, test } from 'vitest';

function fixture(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8');
}

test.each([
  ['valid-basic-nodes.json', true],
  ['valid-transparent-frames.json', true],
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

test('teaches the validated Auto Layout rules with a valid example', () => {
  const built = buildPrompt('Show system status', undefined);
  if (!built.ok) throw new Error(built.error.message);

  expect(built.value).toContain('Rhonde Kit prompt v2');
  expect(built.value).toContain('omit x and y');
  expect(built.value).toContain('omit width');
  expect(built.value).toContain('omit height');
  const example = built.value.match(/\nAUTO LAYOUT EXAMPLE\n([^\n]+)/)?.[1];
  if (!example) throw new Error('The prompt must include an Auto Layout example.');
  const parsed: unknown = JSON.parse(example);
  expect(validatePlan(parsed).ok).toBe(true);
});

test('gives a usable fix request for conflicting coordinates and dimensions', () => {
  const result = validatePlan({
    version: 1,
    nodes: [
      { key: 'panel', name: 'Status panel', type: 'FRAME', layout: { direction: 'VERTICAL' } },
      {
        key: 'label',
        name: 'Status label',
        type: 'TEXT',
        parent: 'panel',
        text: 'All systems operational',
        x: 16,
        y: 12,
        widthMode: 'FILL',
        width: 280,
        heightMode: 'HUG',
        height: 24,
      },
    ],
  });
  if (result.ok) throw new Error('The validator accepted conflicting Auto Layout properties.');

  const repair = buildRepairPrompt(result.error);
  expect(repair).toContain('/nodes/1/absolute: Remove x and y');
  expect(repair).toContain('/nodes/1/width: Omit width when widthMode is FILL');
  expect(repair).toContain('/nodes/1/height: Omit height when heightMode is HUG');
  expect(repair).toContain('Return the full corrected JSON object only.');
});

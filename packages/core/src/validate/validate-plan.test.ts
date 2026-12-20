import { expect, test } from 'vitest';
import { validatePlan } from './validate-plan';

const frame = { type: 'FRAME', key: 'card', name: 'Card' };
const vertical = { direction: 'VERTICAL' };

test('reports missing parents, unsupported fields and cycles', () => {
  const unsupported = validatePlan({ version: 1, nodes: [{ ...frame, extra: true }] });
  expect(unsupported.ok ? [] : unsupported.error.map((error) => error.path)).toContain(
    '/nodes/0/extra',
  );
  const error = validatePlan({
    version: 1,
    nodes: [
      { ...frame, parent: 'another' },
      { ...frame, key: 'another', parent: 'card' },
      { ...frame, key: 'third', parent: 'absent' },
    ],
  });
  expect(error.ok ? [] : error.error.map((issue) => issue.code)).toEqual([
    'invalid_tree',
    'invalid_tree',
    'missing_reference',
  ]);
});

test('rejects layout that Figma would silently reinterpret', () => {
  const result = validatePlan({
    version: 1,
    nodes: [
      { ...frame, widthMode: 'HUG', layout: vertical },
      { ...frame, key: 'child', parent: 'card', x: 12, widthMode: 'FILL' },
    ],
  });
  expect(result.ok ? [] : result.error.map((issue) => issue.path)).toEqual([
    '/nodes/1/absolute',
    '/nodes/1/widthMode',
  ]);
});

test('enforces node and nesting limits', () => {
  const nodes = Array.from({ length: 501 }, (_, index) => ({ ...frame, key: String(index) }));
  const over = validatePlan({ version: 1, nodes });
  expect(over.ok ? [] : over.error.map((issue) => issue.path)).toEqual(['/nodes']);
  const deep = validatePlan({
    version: 1,
    nodes: nodes
      .slice(0, 21)
      .map((node, index) => (index === 0 ? node : { ...node, parent: String(index - 1) })),
  });
  expect(deep.ok ? [] : deep.error.map((issue) => issue.path)).toContain('/nodes/20/parent');
});

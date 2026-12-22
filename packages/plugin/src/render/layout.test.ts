import type { PlanNode } from '@rhonde-kit/core';
import { expect, test, vi } from 'vitest';
import { applyVisuals } from './layout';
import type { RenderedNode } from './layout';
import { Values } from './paint';

const frame = { type: 'FRAME', key: 'row', name: 'Row' } as const;
const white: SolidPaint = { type: 'SOLID', color: { r: 1, g: 1, b: 1 } };

function fixture(type: RenderedNode['type'] = 'FRAME') {
  const setFillStyleIdAsync = vi.fn(() => Promise.resolve());
  const node = { type, fills: [white], setFillStyleIdAsync } as unknown as RenderedNode;
  return { node, values: new Values(new Map(), node), setFillStyleIdAsync };
}

test.each([
  frame,
  { ...frame, parent: 'card', layout: { direction: 'HORIZONTAL' as const } },
  { ...frame, fills: [] },
])('clears Figma’s default white paint on an unpainted frame %j', async (spec) => {
  const { node, values } = fixture();
  await applyVisuals(node, { spec }, values);
  expect(node.fills).toEqual([]);
});

test.each(['#FFFFFF', '#121212'])('preserves an explicit %s frame background', async (color) => {
  const { node, values } = fixture();
  const spec: PlanNode = { ...frame, fills: [{ type: 'SOLID', color }] };
  await applyVisuals(node, { spec }, values);
  expect(node.fills).toEqual([values.solid(color)]);
});

test('applies a linked paint style without clearing the resulting fill', async () => {
  const { node, values, setFillStyleIdAsync } = fixture();
  const fillStyle = { id: 'style-1' } as PaintStyle;
  const spec = { ...frame, fillStyle: { id: fillStyle.id } };
  await applyVisuals(node, { spec, fillStyle }, values);
  expect(setFillStyleIdAsync).toHaveBeenCalledWith(fillStyle.id);
  expect(node.fills).toEqual([white]);
});

test.each(['TEXT', 'RECTANGLE', 'ELLIPSE', 'INSTANCE', 'COPY'] as const)(
  'preserves existing paints for %s without a fill override',
  async (type) => {
    const { node, values } = fixture(type === 'COPY' ? 'FRAME' : type);
    const base = { key: 'item', name: 'Item' };
    const spec: PlanNode =
      type === 'COPY'
        ? { ...base, type, source: { id: '1:2' } }
        : type === 'INSTANCE'
          ? { ...base, type, component: { id: '1:3' } }
          : type === 'TEXT'
            ? { ...base, type, text: 'Example' }
            : { ...base, type };
    await applyVisuals(node, { spec }, values);
    expect(node.fills).toEqual([white]);
  },
);

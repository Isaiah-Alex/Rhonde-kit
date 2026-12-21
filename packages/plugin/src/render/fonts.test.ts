import { afterEach, expect, test, vi } from 'vitest';
import { preparePlan } from './preflight';

afterEach(() => vi.unstubAllGlobals());

const family = 'Segoe UI';
const regular = { family, style: 'Regular' };
const semibold = { family, style: 'Semibold' };
const split = { family: 'Segoe UI Semibold', style: 'Regular' };

function setup(available: FontName[]) {
  const list = vi.fn(() => Promise.resolve(available.map((fontName) => ({ fontName }))));
  const load = vi.fn((font: FontName) =>
    available.some((item) => item.family === font.family && item.style === font.style)
      ? Promise.resolve()
      : Promise.reject(new Error('Unavailable')),
  );
  vi.stubGlobal('figma', { listAvailableFontsAsync: list, loadFontAsync: load });
  return { list, load };
}

function planWith(font: FontName) {
  return {
    version: 1 as const,
    nodes: [{ type: 'TEXT' as const, key: 'title', name: 'Title', text: 'Example', font }],
  };
}

test.each([
  [{ family, style: 'Semi Bold' }, semibold],
  [{ family, style: 'Semi-Bold' }, semibold],
  [semibold, split],
  [split, semibold],
])('prepares the actual Figma face for %j when listed as %j', async (requested, canonical) => {
  const { load } = setup([regular, canonical]);
  const plan = planWith(requested);
  const prepared = await preparePlan(plan);
  expect(load).toHaveBeenCalledWith(canonical);
  expect(prepared.nodes[0]?.node.spec).toMatchObject({ font: canonical });
  expect(plan.nodes[0]?.font).toEqual(requested);
});

test('never treats Regular as Semibold', async () => {
  const { load } = setup([regular]);
  await expect(preparePlan(planWith(semibold))).rejects.toThrow(/Segoe UI Semibold/);
  expect(load).not.toHaveBeenCalledWith(regular);
});

test.each([
  [
    { family: 'Sample Sans', style: 'Extra Light Italic' },
    { family: 'Sample Sans ExtraLight', style: 'Italic' },
  ],
  [
    { family: 'Sample Serif Medium', style: 'Regular' },
    { family: 'Sample Serif', style: 'Medium' },
  ],
  [
    { family: 'Sample Mono', style: 'Bold Italic' },
    { family: 'Sample Mono Bold Italic', style: 'Regular' },
  ],
  [
    { family: ' sample  sans ', style: 'semi-BOLD' },
    { family: 'Sample Sans', style: 'SemiBold' },
  ],
])('recognizes equivalent naming across families %j', async (requested, canonical) => {
  setup([canonical]);
  expect((await preparePlan(planWith(requested))).nodes[0]?.node.spec).toMatchObject({
    font: canonical,
  });
});

test('does not guess between equivalent names, other weights or italic variants', async () => {
  const { load } = setup([
    semibold,
    split,
    { family, style: 'Bold' },
    { family, style: 'Semi Bold Italic' },
  ]);
  await expect(preparePlan(planWith({ family, style: 'Semi-Bold' }))).rejects.toThrow(/Semi-Bold/);
  expect(load).toHaveBeenCalledTimes(1);
});

test('exact loads take precedence even when similar names exist', async () => {
  const { list } = setup([semibold, split]);
  await preparePlan(planWith(semibold));
  expect(list).not.toHaveBeenCalled();
});

test('reports a listed face that still fails to load without substituting an alias', async () => {
  const { load } = setup([semibold, split]);
  load.mockRejectedValue(new Error('private system message'));
  await expect(preparePlan(planWith(semibold))).rejects.toThrow(
    /listed by Figma but failed to load/,
  );
  expect(load).toHaveBeenCalledTimes(1);
});

test('a matching plan alias cannot bypass missing fonts on an existing reference', async () => {
  setup([split]);
  Object.assign(figma, {
    getNodeByIdAsync: () =>
      Promise.resolve({ type: 'TEXT', id: '1:2', hasMissingFont: true, fontName: semibold }),
  });
  const copy = {
    key: 'source',
    type: 'COPY' as const,
    name: 'Reference',
    source: { id: '1:2' },
    edits: [{ text: 'New' }],
  };
  await expect(
    preparePlan({ version: 1, nodes: [...planWith(semibold).nodes, copy] }),
  ).rejects.toThrow(/Segoe UI Semibold/);
});

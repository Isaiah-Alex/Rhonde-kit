import type { PluginMessage, UiRequest } from '@rhonde-kit/core';
import { afterEach, expect, test, vi } from 'vitest';
import { attachRouter } from './router';

type TestElement = {
  id: string;
  name: string;
  type: 'RECTANGLE';
  width: number;
  height: number;
  removed: boolean;
  setPluginData: () => void;
  resize: () => void;
  remove: () => void;
};

function harness() {
  const messages: PluginMessage[] = [];
  const events = new Map<string, () => void>();
  const layers: TestElement[] = [];
  const ui = {
    onmessage: (input: unknown): void => {
      void input;
    },
    postMessage: (message: PluginMessage): void => {
      messages.push(message);
    },
  };
  const createRectangle = vi.fn(() => {
    const layer: TestElement = {
      id: String(layers.length + 1),
      name: 'Rectangle',
      type: 'RECTANGLE',
      width: 100,
      height: 100,
      removed: false,
      setPluginData: () => {},
      resize: () => {},
      remove: () => {
        layer.removed = true;
      },
    };
    layers.push(layer);
    return layer;
  });
  const loadFontAsync = vi.fn(() => Promise.resolve());
  vi.stubGlobal('figma', {
    ui,
    createRectangle,
    loadFontAsync,
    viewport: { center: { x: 0, y: 0 } },
    currentPage: { id: 'page', type: 'PAGE', appendChild: () => {} },
    on: (event: string, handler: () => void) => {
      events.set(event, handler);
    },
    commitUndo: () => {},
    clientStorage: {
      getAsync: () => Promise.resolve(undefined),
      setAsync: () => Promise.resolve(),
    },
  });
  attachRouter();
  async function request(input: UiRequest) {
    ui.onmessage(input);
    return await vi.waitFor(() => {
      const result = messages.find((item) => item.kind === 'reply' && item.id === input.id);
      if (result?.kind !== 'reply') throw new Error('Waiting for Figma reply.');
      return result.result;
    });
  }
  return { request, events, layers, createRectangle, loadFontAsync, messages };
}

const plan = { version: 1, nodes: [{ key: 'one', name: 'First', type: 'RECTANGLE' }] };
afterEach(() => vi.unstubAllGlobals());

test('preview leaves the canvas untouched and a selection change invalidates approval', async () => {
  const { request, events, createRectangle } = harness();
  const preview = await request({ type: 'prepare', id: '1', plan });
  if (!preview.ok || preview.value.type !== 'preview') throw new Error('Expected a preview.');
  expect(createRectangle).not.toHaveBeenCalled();
  events.get('selectionchange')?.();
  const reply = await request({ type: 'render', id: '2', previewId: preview.value.previewId });
  expect(reply).toMatchObject({ ok: false, error: { code: 'STALE_PREVIEW' } });
  expect(createRectangle).not.toHaveBeenCalled();
});

test('a partial render removes the layer from that run', async () => {
  const { request, createRectangle, layers } = harness();
  const second = { key: 'two', name: 'Second', type: 'RECTANGLE' };
  const preview = await request({
    type: 'prepare',
    id: '1',
    plan: { ...plan, nodes: [...plan.nodes, second] },
  });
  if (!preview.ok || preview.value.type !== 'preview') throw new Error('Expected a preview.');
  const create = createRectangle.getMockImplementation();
  createRectangle.mockImplementationOnce(() => {
    if (!create) throw new Error('Missing create fake.');
    const layer = create();
    createRectangle.mockImplementationOnce(() => {
      throw new Error('Figma rejected the second layer.');
    });
    return layer;
  });
  const response = await request({ type: 'render', id: '2', previewId: preview.value.previewId });
  expect(response).toMatchObject({ ok: false, error: { code: 'RENDER_FAILED' } });
  expect(layers.map((layer) => layer.removed)).toEqual([true]);
});

test('missing fonts fail preflight before any layers are created', async () => {
  const { request, loadFontAsync, createRectangle } = harness();
  loadFontAsync.mockRejectedValue(new Error('Font unavailable.'));
  const text = { key: 'label', name: 'Label', type: 'TEXT', text: 'Status' };
  const preview = await request({
    type: 'prepare',
    id: '1',
    plan: { ...plan, nodes: [...plan.nodes, text] },
  });
  expect(preview).toMatchObject({ ok: false, error: { code: 'MISSING_FONT' } });
  expect(createRectangle).not.toHaveBeenCalled();
});

test('concurrent requests cannot reuse one approved preview', async () => {
  const { request, createRectangle } = harness();
  const preview = await request({ type: 'prepare', id: '1', plan });
  if (!preview.ok || preview.value.type !== 'preview') throw new Error('Expected a preview.');
  const previewId = preview.value.previewId;
  const [first, second] = await Promise.all([
    request({ type: 'render', id: '2', previewId }),
    request({ type: 'render', id: '3', previewId }),
  ]);
  expect(first).toMatchObject({ ok: true, value: { type: 'run' } });
  expect(second).toMatchObject({ ok: false, error: { code: 'BUSY' } });
  expect(createRectangle).toHaveBeenCalledTimes(1);
});

test('reports unexpected plugin failures without leaking exception text and accepts a new preview', async () => {
  const { request, createRectangle, messages } = harness();
  const preview = await request({ id: 'ui-1', type: 'prepare', plan });
  if (!preview.ok || preview.value.type !== 'preview') throw new Error('Expected preview.');
  createRectangle.mockImplementationOnce(() => {
    throw new TypeError('private layer');
  });
  await request({ id: 'ui-2', type: 'render', previewId: preview.value.previewId });
  expect(messages.find((item) => item.kind === 'diagnostic')).toMatchObject({
    event: { stage: 'render', name: 'TypeError', requestId: 'ui-2' },
  });
  expect(JSON.stringify(messages)).not.toContain('private layer');
  expect(await request({ id: 'ui-3', type: 'prepare', plan })).toMatchObject({
    ok: true,
    value: { type: 'preview' },
  });
});

test('the banner names the requested family and style without the external error', async () => {
  const { request, loadFontAsync } = harness();
  loadFontAsync.mockRejectedValue(new Error('private failure'));
  const font = { family: 'Sample Sans', style: 'Semi Bold' };
  const text = { key: 'label', name: 'Label', type: 'TEXT', text: 'Status', font };
  const result = await request({
    type: 'prepare',
    id: 'ui-1',
    plan: { version: 1, nodes: [text] },
  });
  expect(loadFontAsync).toHaveBeenCalledExactlyOnceWith(font);
  expect(result).toMatchObject({ ok: false, error: { code: 'MISSING_FONT' } });
  if (!result.ok) {
    expect(result.error.message).toContain('Sample Sans');
    expect(result.error.message).toContain('Semi Bold');
    expect(result.error.message).not.toContain('private failure');
  }
});

test('a missing font on copied text is identified before editing', async () => {
  const { request, loadFontAsync } = harness();
  Object.assign(figma, {
    getNodeByIdAsync: () =>
      Promise.resolve({
        id: '1:2',
        type: 'TEXT',
        hasMissingFont: true,
        fontName: { family: 'Sample Serif', style: 'Italic' },
      }),
  });
  const copy = {
    key: 'copy',
    name: 'Copy',
    type: 'COPY',
    source: { id: '1:2' },
    edits: [{ text: 'New' }],
  };
  const result = await request({
    type: 'prepare',
    id: 'ui-2',
    plan: { version: 1, nodes: [copy] },
  });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.message).toContain('Sample Serif Italic');
  expect(loadFontAsync).not.toHaveBeenCalled();
});

test('mixed text reports only the unavailable face', async () => {
  const { request, loadFontAsync } = harness();
  const available = { family: 'Sample Sans', style: 'Regular' };
  const missing = { family: 'Sample Sans', style: 'Bold' };
  const mixed = Symbol('mixed');
  Object.assign(figma, {
    mixed,
    listAvailableFontsAsync: () => Promise.resolve([{ fontName: available }]),
    getNodeByIdAsync: () =>
      Promise.resolve({
        id: '1:2',
        type: 'TEXT',
        hasMissingFont: true,
        fontName: mixed,
        characters: 'Text',
        getRangeAllFontNames: () => [available, missing],
      }),
  });
  const copy = {
    key: 'copy',
    name: 'Copy',
    type: 'COPY',
    source: { id: '1:2' },
    edits: [{ text: 'New' }],
  };
  const result = await request({
    type: 'prepare',
    id: 'ui-3',
    plan: { version: 1, nodes: [copy] },
  });
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error.message).toContain('Sample Sans Bold');
    expect(result.error.message).not.toContain('Regular');
  }
  expect(loadFontAsync).not.toHaveBeenCalled();
});

test('one preflight lists every unavailable family and style once, including styles and copies', async () => {
  const { request, createRectangle } = harness();
  const regular = { family: 'Sample Sans', style: 'Regular' };
  const bold = { ...regular, style: 'Bold' };
  const serif = { family: 'Sample Serif', style: 'Italic' };
  const mono = { family: 'Sample Mono', style: 'Medium' };
  const load = vi.fn((font: FontName) =>
    font.family === 'Inter' ? Promise.resolve() : Promise.reject(new Error('private failure')),
  );
  Object.assign(figma, {
    loadFontAsync: load,
    getStyleByIdAsync: () => Promise.resolve({ type: 'TEXT', name: 'Heading', fontName: serif }),
    getNodeByIdAsync: () =>
      Promise.resolve({ id: '1:2', type: 'TEXT', hasMissingFont: true, fontName: mono }),
  });
  const text = { name: 'Label', type: 'TEXT', text: 'Status' };
  const nodes = [
    ...plan.nodes,
    { ...text, key: 'default' },
    { ...text, key: 'a', font: regular },
    { ...text, key: 'b', font: bold },
    { ...text, key: 'c', font: regular },
    { ...text, key: 'd', textStyle: { id: 'style-1' } },
    { key: 'e', name: 'Copy', type: 'COPY', source: { id: '1:2' }, edits: [{ text: 'New' }] },
  ];
  const result = await request({ type: 'prepare', id: 'ui-4', plan: { version: 1, nodes } });
  if (result.ok) throw new Error('Expected a font error.');
  expect(result.error.code).toBe('MISSING_FONT');
  for (const font of [regular, bold, serif, mono]) {
    expect(result.error.message.split(`${font.family} ${font.style}`)).toHaveLength(2);
  }
  expect(result.error.message).not.toMatch(/Inter|private failure/);
  expect(load).toHaveBeenCalledTimes(4);
  expect(createRectangle).not.toHaveBeenCalled();
});

test('font failures across batches clear after a successful retry', async () => {
  const { request, loadFontAsync } = harness();
  const nodes = Array.from({ length: 15 }, (_, index) => ({
    key: `label-${index}`,
    name: 'Label',
    type: 'TEXT',
    text: 'Status',
    font: { family: `Sample ${index}`, style: 'Regular' },
  }));
  loadFontAsync.mockRejectedValue(new Error('Unavailable'));
  const first = await request({ type: 'prepare', id: 'ui-5', plan: { version: 1, nodes } });
  if (first.ok) throw new Error('Expected missing fonts.');
  for (const node of nodes) expect(first.error.message).toContain(`${node.font.family} Regular`);
  loadFontAsync.mockResolvedValue(undefined);
  const retry = await request({ type: 'prepare', id: 'ui-6', plan: { version: 1, nodes } });
  expect(retry).toMatchObject({ ok: true, value: { type: 'preview' } });
});

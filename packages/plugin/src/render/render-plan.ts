import { maxPlanNodes } from '@rhonde-kit/core';
import { CreatedLayers } from '../history/ownership';
import { PluginProblem } from '../problem';
import { applyLayout, applyVisuals } from './layout';
import type { RenderedNode } from './layout';
import { Values } from './paint';
import { defaultFont } from './preflight';
import type { PreparedPlan } from './preflight';
import type { ResolvedNode } from './resources';
import { nodeAtPath } from './tree';

type Input = PreparedPlan['nodes'][number];

function createNode({ spec, component, copySource }: ResolvedNode): RenderedNode {
  switch (spec.type) {
    case 'FRAME':
      return figma.createFrame();
    case 'TEXT':
      return figma.createText();
    case 'RECTANGLE':
      return figma.createRectangle();
    case 'ELLIPSE':
      return figma.createEllipse();
    case 'INSTANCE':
      if (component) return component.createInstance();
      break;
    case 'COPY':
      if (copySource) return copySource.clone();
      break;
  }
  throw new PluginProblem('MISSING_RESOURCE', 'A reusable layer is no longer available.');
}

async function applyContent(
  layer: RenderedNode,
  input: Input,
  values: Values,
  created: CreatedLayers,
): Promise<void> {
  const {
    node: { spec, textStyle },
    edits,
    properties,
  } = input;
  if (layer.type === 'TEXT' && spec.type === 'TEXT') {
    layer.fontName = textStyle?.fontName ?? spec.font ?? defaultFont;
    if (textStyle) await layer.setTextStyleIdAsync(textStyle.id);
    if (spec.fontSize !== undefined) layer.fontSize = values.number(spec.fontSize, 0, true);
    layer.characters = spec.text;
  }
  if (layer.type === 'INSTANCE' && spec.type === 'INSTANCE' && Object.keys(properties).length) {
    try {
      layer.setProperties(properties);
    } finally {
      created.refresh(layer);
    }
  }
  for (const { path, edit } of edits) {
    const target = nodeAtPath(layer, path);
    if (!target || (edit.text !== undefined && target.type !== 'TEXT')) {
      throw new PluginProblem(
        'RENDER_FAILED',
        'A copy edit no longer matches the referenced layer.',
      );
    }
    if (edit.name !== undefined) target.name = edit.name;
    if (edit.visible !== undefined) target.visible = edit.visible;
    if (edit.text !== undefined && target.type === 'TEXT') target.characters = edit.text;
  }
}

function frameWarnings(frames: readonly FrameNode[]): string[] {
  let collapsed = 0;
  let clipped = 0;
  for (const frame of frames) {
    if (!frame.children.length) continue;
    if (frame.width <= 0.01 || frame.height <= 0.01) collapsed++;
    const box = frame.absoluteBoundingBox;
    if (!frame.clipsContent || !box) continue;
    const tolerance = 0.05;
    if (
      frame.children.some((child) => {
        const bounds = child.absoluteBoundingBox;
        return (
          child.visible &&
          bounds &&
          (bounds.x < box.x - tolerance ||
            bounds.y < box.y - tolerance ||
            bounds.x + bounds.width > box.x + box.width + tolerance ||
            bounds.y + bounds.height > box.y + box.height + tolerance)
        );
      })
    )
      clipped++;
  }
  return [
    ...(collapsed ? [`${collapsed} frame(s) with children collapsed to nearly zero size.`] : []),
    ...(clipped ? [`${clipped} frame(s) clip part of their contents.`] : []),
  ];
}

export async function renderPlan(
  prepared: PreparedPlan,
  page: PageNode,
  created: CreatedLayers,
  onProgress: (completed: number, total: number) => void,
): Promise<string[]> {
  const { nodes, variables, warnings } = prepared;
  const byKey = new Map<string, FrameNode>();
  const position = { ...figma.viewport.center };
  let completed = 0;

  for (const input of nodes) {
    if (figma.currentPage.id !== page.id)
      throw new PluginProblem(
        'STALE_PREVIEW',
        'The page changed during creation. Preview the plan again.',
      );
    const { spec } = input.node;
    const parent = spec.parent ? byKey.get(spec.parent) : page;
    if (!parent) throw new PluginProblem('INVALID_PLAN', 'A layer’s parent is missing.');
    const layer = createNode(input.node);
    created.add(layer);
    parent.appendChild(layer);
    layer.name = spec.name;
    const values = new Values(variables, layer);
    await applyContent(layer, input, values, created);
    if (created.allIds().length > maxPlanNodes)
      throw new PluginProblem('PLAN_TOO_LARGE', 'The generated layers exceeded the run limit.');
    await applyVisuals(layer, input.node, values);
    applyLayout(layer, spec, parent, values, position);
    if (!spec.parent) position.y = Math.max(position.y, layer.y + layer.height + 32);
    if (layer.type === 'FRAME') byKey.set(spec.key, layer);
    onProgress(++completed, nodes.length);
  }
  return [...warnings, ...frameWarnings([...byKey.values()])];
}

import type { PlanNode } from '@rhonde-kit/core';
import { Values } from './paint';
import type { ResolvedNode } from './resources';

export type RenderedNode = FrameNode | TextNode | RectangleNode | EllipseNode | InstanceNode;

function configureFrame(
  node: FrameNode,
  spec: Extract<PlanNode, { type: 'FRAME' }>,
  values: Values,
): void {
  if (spec.layout) {
    const { direction, gap, padding, justify, align } = spec.layout;
    node.layoutMode = direction;
    if (gap !== undefined) node.itemSpacing = values.number(gap);
    if (justify !== undefined) node.primaryAxisAlignItems = justify;
    if (align !== undefined) node.counterAxisAlignItems = align;
    if (padding?.top !== undefined) node.paddingTop = values.number(padding.top);
    if (padding?.right !== undefined) node.paddingRight = values.number(padding.right);
    if (padding?.bottom !== undefined) node.paddingBottom = values.number(padding.bottom);
    if (padding?.left !== undefined) node.paddingLeft = values.number(padding.left);
  }
  if (spec.clip !== undefined) node.clipsContent = spec.clip;
}

function configureText(node: TextNode, spec: Extract<PlanNode, { type: 'TEXT' }>): void {
  const naturalWidth =
    spec.width === undefined && spec.widthMode !== 'FIXED' && spec.widthMode !== 'FILL';
  const naturalHeight =
    spec.height === undefined && spec.heightMode !== 'FIXED' && spec.heightMode !== 'FILL';
  node.textAutoResize = naturalHeight ? (naturalWidth ? 'WIDTH_AND_HEIGHT' : 'HEIGHT') : 'NONE';
}

function resize(node: RenderedNode, spec: PlanNode, values: Values): void {
  if (spec.width !== undefined || spec.height !== undefined) {
    const width = spec.width === undefined ? node.width : values.number(spec.width, 0, true);
    const height = spec.height === undefined ? node.height : values.number(spec.height, 0, true);
    node.resize(Math.max(width, 0.01), Math.max(height, 0.01));
  }
  if (spec.widthMode !== undefined) node.layoutSizingHorizontal = spec.widthMode;
  if (spec.heightMode !== undefined) node.layoutSizingVertical = spec.heightMode;
}

export function applyLayout(
  node: RenderedNode,
  spec: PlanNode,
  parent: PageNode | FrameNode,
  values: Values,
  defaultPosition: { x: number; y: number },
): void {
  if (node.type === 'FRAME' && spec.type === 'FRAME') configureFrame(node, spec, values);
  if (node.type === 'TEXT' && spec.type === 'TEXT') configureText(node, spec);
  if (parent.type === 'FRAME' && parent.layoutMode !== 'NONE') {
    node.layoutPositioning = spec.absolute ? 'ABSOLUTE' : 'AUTO';
  }
  resize(node, spec, values);
  if (parent.type === 'PAGE' || parent.layoutMode === 'NONE' || spec.absolute) {
    node.x = spec.x ?? (parent.type === 'PAGE' ? defaultPosition.x : 0);
    node.y = spec.y ?? (parent.type === 'PAGE' ? defaultPosition.y : 0);
  }
}

export async function applyVisuals(
  node: RenderedNode,
  { spec, fillStyle, effectStyle }: ResolvedNode,
  values: Values,
): Promise<void> {
  if (spec.visible !== undefined) node.visible = spec.visible;
  if ('opacity' in spec && spec.opacity !== undefined) node.opacity = spec.opacity;
  if ('radius' in spec && spec.radius !== undefined && 'cornerRadius' in node) {
    node.cornerRadius = values.number(spec.radius);
  }
  if (fillStyle) await node.setFillStyleIdAsync(fillStyle.id);
  else if ('fills' in spec && spec.fills)
    node.fills = spec.fills.map((paint) => values.paint(paint));
  // New Figma frames start white. A COPY of a frame keeps its source paints.
  else if (spec.type === 'FRAME') node.fills = [];
  if (effectStyle) await node.setEffectStyleIdAsync(effectStyle.id);
  else if ('shadows' in spec && spec.shadows)
    node.effects = spec.shadows.map((shadow) => values.shadow(shadow));
  if ('stroke' in spec && spec.stroke) {
    node.strokes = [values.solid(spec.stroke.color)];
    node.strokeWeight = values.number(spec.stroke.weight);
    if (spec.stroke.align !== undefined) node.strokeAlign = spec.stroke.align;
  }
}

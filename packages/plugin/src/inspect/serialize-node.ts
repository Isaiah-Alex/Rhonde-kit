import type { Detail, LayerInfo, ResourceInfo } from '@rhonde-kit/core';

export function details(value: Record<string, unknown>): Detail {
  // Figma includes symbols for mixed fields. Export a plain JSON snapshot.
  return JSON.parse(JSON.stringify(value)) as Detail;
}

export function resource(
  id: string,
  name: string,
  type: string,
  values: Record<string, unknown>,
): ResourceInfo {
  return { id, name, type, details: details(values) };
}

export function serializeNode(node: SceneNode): LayerInfo {
  const values: Record<string, unknown> = { visible: node.visible };
  if ('width' in node)
    Object.assign(values, { x: node.x, y: node.y, width: node.width, height: node.height });
  if ('opacity' in node) values.opacity = node.opacity;
  if ('fills' in node) Object.assign(values, { fills: node.fills, fillStyleId: node.fillStyleId });
  if ('strokes' in node)
    Object.assign(values, {
      strokes: node.strokes,
      strokeWeight: node.strokeWeight,
      strokeStyleId: node.strokeStyleId,
    });
  if ('effects' in node)
    Object.assign(values, { effects: node.effects, effectStyleId: node.effectStyleId });
  if ('cornerRadius' in node) values.cornerRadius = node.cornerRadius;
  if ('boundVariables' in node) values.boundVariables = node.boundVariables;
  if ('layoutMode' in node) {
    Object.assign(values, {
      layoutMode: node.layoutMode,
      gap: node.itemSpacing,
      padding: {
        top: node.paddingTop,
        right: node.paddingRight,
        bottom: node.paddingBottom,
        left: node.paddingLeft,
      },
      justify: node.primaryAxisAlignItems,
      align: node.counterAxisAlignItems,
      clip: node.clipsContent,
    });
  }
  if ('layoutSizingHorizontal' in node)
    Object.assign(values, {
      widthMode: node.layoutSizingHorizontal,
      heightMode: node.layoutSizingVertical,
      absolute: node.layoutPositioning === 'ABSOLUTE',
    });
  if (node.type === 'TEXT')
    Object.assign(values, {
      text: node.characters.slice(0, 2_000),
      font: node.fontName,
      fontSize: node.fontSize,
      lineHeight: node.lineHeight,
      textStyleId: node.textStyleId,
    });
  if (node.type === 'INSTANCE')
    Object.assign(values, {
      componentProperties: node.componentProperties,
      variantProperties: node.variantProperties,
    });

  return {
    id: node.id,
    name: node.name,
    type: node.type,
    parentId: node.parent?.id ?? null,
    details: details(values),
  };
}

export function componentResource(node: ComponentNode | ComponentSetNode): ResourceInfo {
  if (node.type === 'COMPONENT_SET') {
    return resource(node.id, node.name, node.type, {
      defaultVariant: node.defaultVariant.id,
      properties: node.componentPropertyDefinitions,
    });
  }
  const set = node.parent?.type === 'COMPONENT_SET' ? node.parent : undefined;
  return resource(node.id, node.name, node.type, {
    properties: set?.componentPropertyDefinitions ?? node.componentPropertyDefinitions,
    variantProperties: node.variantProperties,
    componentSetId: set?.id,
  });
}

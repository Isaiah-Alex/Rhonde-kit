import { maxPlanDepth, maxPlanNodes } from '@rhonde-kit/core';
import type { Inspection, InspectionScope, LayerInfo, ResourceInfo } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';
import { componentResource, resource, serializeNode } from './serialize-node';

const maxResources = 500;

async function collectLayers(roots: readonly SceneNode[]): Promise<{
  layers: LayerInfo[];
  components: Map<string, ResourceInfo>;
  truncated: boolean;
}> {
  const layers: LayerInfo[] = [];
  const components = new Map<string, ResourceInfo>();
  const seen = new Set<string>();
  let truncated = false;

  async function visit(node: SceneNode, depth: number): Promise<void> {
    if (seen.has(node.id)) return;
    if (depth > maxPlanDepth || layers.length >= maxPlanNodes) {
      truncated = true;
      return;
    }
    seen.add(node.id);
    const layer = serializeNode(node);
    layers.push(layer);
    if (node.type === 'INSTANCE') {
      const component = await node.getMainComponentAsync().catch(() => null);
      if (component) {
        layer.details.componentId = component.id;
        components.set(component.id, componentResource(component));
      }
    }
    if ('children' in node) {
      for (const child of node.children) {
        await visit(child, depth + 1);
        if (layers.length >= maxPlanNodes) {
          truncated ||= child !== node.children.at(-1);
          break;
        }
      }
    }
  }
  for (const root of roots) {
    await visit(root, 1);
    if (layers.length >= maxPlanNodes) {
      truncated ||= root !== roots.at(-1);
      break;
    }
  }
  return { layers, components, truncated };
}

async function collectStyles(): Promise<ResourceInfo[]> {
  const [paint, text, effects, variables, collections] = await Promise.all([
    figma.getLocalPaintStylesAsync(),
    figma.getLocalTextStylesAsync(),
    figma.getLocalEffectStylesAsync(),
    figma.variables.getLocalVariablesAsync(),
    figma.variables.getLocalVariableCollectionsAsync(),
  ]);
  const modes = new Map(collections.map((item) => [item.id, item]));
  return [
    ...paint.map((item) => resource(item.id, item.name, 'PAINT_STYLE', { paints: item.paints })),
    ...text.map((item) =>
      resource(item.id, item.name, 'TEXT_STYLE', {
        font: item.fontName,
        fontSize: item.fontSize,
        lineHeight: item.lineHeight,
        letterSpacing: item.letterSpacing,
      }),
    ),
    ...effects.map((item) =>
      resource(item.id, item.name, 'EFFECT_STYLE', { effects: item.effects }),
    ),
    ...variables.map((item) => {
      const collection = modes.get(item.variableCollectionId);
      return resource(item.id, item.name, 'VARIABLE', {
        resolvedType: item.resolvedType,
        values: item.valuesByMode,
        collection: collection && {
          id: collection.id,
          name: collection.name,
          modes: collection.modes,
        },
      });
    }),
  ];
}

async function collectComponents(
  pages: readonly PageNode[],
  found: Map<string, ResourceInfo>,
  includeOtherPages: boolean,
): Promise<boolean> {
  let truncated = false;
  for (const page of pages) {
    if (includeOtherPages) await page.loadAsync();
    for (const node of page.findAllWithCriteria({ types: ['COMPONENT', 'COMPONENT_SET'] })) {
      if (!found.has(node.id) && found.size >= maxResources) {
        truncated = true;
        break;
      }
      found.set(node.id, componentResource(node));
    }
    if (truncated) break;
  }
  return truncated;
}

export async function inspectDocument(scope: InspectionScope): Promise<Inspection> {
  const page = figma.currentPage;
  if (scope === 'selection' && page.selection.length === 0) {
    throw new PluginProblem('NO_SELECTION', 'Select a layer in Figma or inspect the current page.');
  }
  const roots = scope === 'selection' ? page.selection : scope === 'page' ? page.children : [];
  const [{ layers, components, truncated }, styles] = await Promise.all([
    collectLayers(roots),
    collectStyles(),
  ]);
  const fullCatalogue = scope === 'design-system';
  const more = await collectComponents(
    fullCatalogue ? figma.root.children : [page],
    components,
    fullCatalogue,
  );
  const resources = [...components.values(), ...styles];
  return {
    pageId: page.id,
    scope,
    layers,
    resources: resources.slice(0, maxResources),
    truncated: truncated || more || resources.length > maxResources,
  };
}

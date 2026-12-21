import { maxPlanDepth, maxPlanNodes } from '@rhonde-kit/core';
import type { Plan, PlanColor, PlanNode, PlanScalar } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';
import { orderedNodes, refKey, ResourceResolver } from './resources';
import type { ResolvedNode } from './resources';
import { nodeTree } from './tree';
import type { TreeEntry } from './tree';

export const defaultFont = { family: 'Inter', style: 'Regular' };
type CopyEdit = NonNullable<Extract<PlanNode, { type: 'COPY' }>['edits']>[number];
type NodeInput = {
  node: ResolvedNode;
  edits: { path: number[]; edit: CopyEdit }[];
  properties: Record<string, string | boolean>;
};

export type PreparedPlan = {
  nodes: NodeInput[];
  variables: ReadonlyMap<string, Variable>;
  reused: string[];
  warnings: string[];
};

function validateProperties(
  component: ComponentNode,
  spec: Extract<PlanNode, { type: 'INSTANCE' }>,
) {
  const set = component.parent?.type === 'COMPONENT_SET' ? component.parent : undefined;
  const definitions = set?.componentPropertyDefinitions ?? component.componentPropertyDefinitions;
  const entries = new Map<string, string | boolean>();
  for (const { name, value } of spec.properties ?? []) {
    const definition = Object.hasOwn(definitions, name) ? definitions[name] : undefined;
    if (
      entries.has(name) ||
      !definition ||
      !(
        (definition.type === 'BOOLEAN' && typeof value === 'boolean') ||
        (definition.type === 'TEXT' && typeof value === 'string') ||
        (definition.type === 'VARIANT' &&
          typeof value === 'string' &&
          definition.variantOptions?.includes(value))
      )
    ) {
      throw new PluginProblem(
        'INVALID_PLAN',
        'An instance override does not match an existing text, boolean or variant property.',
      );
    }
    entries.set(name, value);
  }
  return Object.fromEntries(entries);
}

function sourceTree(root: SceneNode, depth: number, budget: number) {
  const entries: TreeEntry[] = [];
  for (const item of nodeTree(root)) {
    if (item.path.length + depth > maxPlanDepth || entries.length >= budget) {
      throw new PluginProblem(
        'PLAN_TOO_LARGE',
        'The referenced layer would exceed the node or nesting limit.',
      );
    }
    entries.push(item);
  }
  return entries;
}

async function missingCopyFont(fonts: readonly FontName[]): Promise<PluginProblem> {
  let missing = fonts;
  if (fonts.length > 1) {
    try {
      const available = await figma.listAvailableFontsAsync();
      const faces = new Set(
        available.map(({ fontName }) => JSON.stringify([fontName.family, fontName.style])),
      );
      missing = fonts.filter(({ family, style }) => !faces.has(JSON.stringify([family, style])));
    } catch {
      // Figma reported a missing font but could not identify the unavailable face.
      missing = [];
    }
  }
  const names = missing.map(({ family, style }) => `“${family} ${style}”`).join(', ');
  return new PluginProblem(
    'MISSING_FONT',
    names
      ? `Missing from the reference text: ${names}. Resolve the missing fonts in Figma, then check again.`
      : 'Figma could not identify the missing font. Check the reference text in Figma and resolve its missing fonts.',
  );
}

async function prepareEdits(
  edits: readonly CopyEdit[],
  tree: ReturnType<typeof sourceTree>,
  resolver: ResourceResolver,
): Promise<NodeInput['edits']> {
  const prepared: NodeInput['edits'] = [];
  const byId = new Map(tree.map((item) => [item.node.id, item]));
  for (const edit of edits) {
    const item = edit.targetId === undefined ? tree[0] : byId.get(edit.targetId);
    if (!item || (edit.text !== undefined && item.node.type !== 'TEXT')) {
      throw new PluginProblem(
        'MISSING_RESOURCE',
        'A copy edit must target the source or a supported descendant.',
      );
    }
    if (edit.text !== undefined && item.node.type === 'TEXT') {
      const text = item.node;
      const hasMissingFont = text.hasMissingFont;
      const fonts =
        text.fontName === figma.mixed
          ? text.getRangeAllFontNames(0, text.characters.length)
          : [text.fontName];
      if (hasMissingFont || fonts.length === 0) throw await missingCopyFont(fonts);
      await Promise.all(fonts.map((font) => resolver.loadFont(font)));
    }
    prepared.push({ path: item.path, edit });
  }
  return prepared;
}

async function resolveVariables(
  spec: PlanNode,
  resolver: ResourceResolver,
  variables: Map<string, Variable>,
): Promise<void> {
  const lookups: { input: PlanColor | PlanScalar | undefined; type: 'COLOR' | 'FLOAT' }[] = [];
  const color = (input: PlanColor): void => {
    lookups.push({ input, type: 'COLOR' });
  };
  const number = (input: PlanScalar | undefined): void => {
    lookups.push({ input, type: 'FLOAT' });
  };
  number(spec.width);
  number(spec.height);
  if ('radius' in spec) number(spec.radius);
  if (spec.type === 'TEXT') number(spec.fontSize);
  if (spec.type === 'FRAME' && spec.layout) {
    number(spec.layout.gap);
    for (const value of Object.values(spec.layout.padding ?? {})) number(value);
  }
  if ('fills' in spec) {
    for (const paint of spec.fills ?? []) {
      if (paint.type === 'SOLID') color(paint.color);
      else for (const stop of paint.stops) color(stop.color);
    }
    if (spec.stroke) {
      color(spec.stroke.color);
      number(spec.stroke.weight);
    }
    for (const shadow of spec.shadows ?? []) {
      color(shadow.color);
      number(shadow.blur);
    }
  }
  for (const { input, type } of lookups) {
    if (typeof input !== 'object') continue;
    const key = refKey(input.variable);
    const existing = variables.get(key);
    if (existing?.resolvedType === type) continue;
    variables.set(key, await resolver.variable(input.variable, type));
  }
}

export async function preparePlan(plan: Plan): Promise<PreparedPlan> {
  const resolver = new ResourceResolver();
  const variables = new Map<string, Variable>();
  const reused = new Set<string>();
  const nodes: NodeInput[] = [];
  const depthByKey = new Map<string, number>();
  let count = 0;

  for (const spec of orderedNodes(plan)) {
    const depth = spec.parent ? (depthByKey.get(spec.parent) ?? 0) + 1 : 1;
    depthByKey.set(spec.key, depth);
    const node: ResolvedNode = { spec };
    let edits: NodeInput['edits'] = [];
    let properties: NodeInput['properties'] = {};
    count++;
    if (count > maxPlanNodes)
      throw new PluginProblem('PLAN_TOO_LARGE', 'Use fewer layers in this run.');
    await resolveVariables(spec, resolver, variables);
    if (spec.type === 'INSTANCE') {
      const component = await resolver.component(spec.component);
      node.component = component;
      count += sourceTree(component, depth, maxPlanNodes - count + 1).length - 1;
      properties = validateProperties(component, spec);
      reused.add(component.name);
    }
    if (spec.type === 'COPY') {
      const source = await resolver.source(spec.source);
      node.copySource = source;
      const tree = sourceTree(source, depth, maxPlanNodes - count + 1);
      count += tree.length - 1;
      edits = await prepareEdits(spec.edits ?? [], tree, resolver);
      reused.add(source.name);
    }
    if ('fillStyle' in spec && spec.fillStyle) {
      node.fillStyle = await resolver.style('PAINT', spec.fillStyle);
      reused.add(node.fillStyle.name);
    }
    if ('effectStyle' in spec && spec.effectStyle) {
      node.effectStyle = await resolver.style('EFFECT', spec.effectStyle);
      reused.add(node.effectStyle.name);
    }
    if (spec.type === 'TEXT') {
      await resolver.loadFont(defaultFont);
      if (spec.textStyle) {
        node.textStyle = await resolver.style('TEXT', spec.textStyle);
        reused.add(node.textStyle.name);
      }
      await resolver.loadFont(node.textStyle?.fontName ?? spec.font ?? defaultFont);
    }
    nodes.push({ node, edits, properties });
  }
  for (const variable of variables.values()) reused.add(variable.name);
  const warnings = variables.size
    ? ['Existing variable values will be applied as fixed values.']
    : [];
  return { nodes, variables, reused: [...reused], warnings };
}

import type { Plan, PlanNode, ResourceRef } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';

export type CopySource = FrameNode | TextNode | RectangleNode | EllipseNode | InstanceNode;
type Style = PaintStyle | TextStyle | EffectStyle;
type Styled = Style['type'];
export type ResolvedNode = {
  spec: PlanNode;
  component?: ComponentNode;
  copySource?: CopySource;
  fillStyle?: PaintStyle;
  textStyle?: TextStyle;
  effectStyle?: EffectStyle;
};

function byReference<T extends { id: string; name: string }>(
  items: readonly T[],
  ref: ResourceRef,
): T | undefined {
  const matches =
    'id' in ref
      ? items.filter((item) => item.id === ref.id)
      : items.filter((item) => item.name === ref.name);
  if (matches.length > 1)
    throw new PluginProblem('MISSING_RESOURCE', 'A resource name is ambiguous. Use its Figma ID.');
  return matches[0];
}

function isCopySource(node: BaseNode): node is CopySource {
  return (
    node.type === 'FRAME' ||
    node.type === 'TEXT' ||
    node.type === 'RECTANGLE' ||
    node.type === 'ELLIPSE' ||
    node.type === 'INSTANCE'
  );
}

export function refKey(ref: ResourceRef): string {
  return 'id' in ref ? `id:${ref.id}` : `name:${ref.name}`;
}

export class ResourceResolver {
  private readonly styles = new Map<Styled, Promise<Style[]>>();
  private variables?: Promise<Variable[]>;
  private availableNodes?: Promise<SceneNode[]>;
  private readonly fonts = new Map<string, Promise<void>>();

  private catalogue(style: Styled): Promise<Style[]> {
    const previous = this.styles.get(style);
    if (previous) return previous;
    const load =
      style === 'PAINT'
        ? figma.getLocalPaintStylesAsync()
        : style === 'TEXT'
          ? figma.getLocalTextStylesAsync()
          : figma.getLocalEffectStylesAsync();
    this.styles.set(style, load);
    return load;
  }

  async style<T extends Styled>(type: T, ref: ResourceRef): Promise<Extract<Style, { type: T }>> {
    const found =
      'id' in ref
        ? await figma.getStyleByIdAsync(ref.id)
        : byReference(await this.catalogue(type), ref);
    if (!found || found.type !== type)
      throw new PluginProblem(
        'MISSING_RESOURCE',
        'An existing style is unavailable. Inspect the design system again.',
      );
    return found as Extract<Style, { type: T }>;
  }

  async variable(ref: ResourceRef, type: VariableResolvedDataType): Promise<Variable> {
    const found =
      'id' in ref
        ? await figma.variables.getVariableByIdAsync(ref.id)
        : byReference(await (this.variables ??= figma.variables.getLocalVariablesAsync()), ref);
    if (!found || found.resolvedType !== type) {
      throw new PluginProblem(
        'MISSING_RESOURCE',
        'An existing variable is missing or has the wrong type.',
      );
    }
    return found;
  }

  private async nodes(): Promise<SceneNode[]> {
    const nodes: SceneNode[] = [];
    for (const page of figma.root.children) {
      await page.loadAsync();
      for (const node of page.findAllWithCriteria({
        types: ['COMPONENT', 'COMPONENT_SET', 'FRAME', 'TEXT', 'RECTANGLE', 'ELLIPSE', 'INSTANCE'],
      }))
        nodes.push(node);
    }
    return nodes;
  }

  private async scene(ref: ResourceRef, predicate: (node: BaseNode) => boolean): Promise<BaseNode> {
    const node =
      'id' in ref
        ? await figma.getNodeByIdAsync(ref.id)
        : byReference((await (this.availableNodes ??= this.nodes())).filter(predicate), ref);
    if (!node || !predicate(node)) {
      throw new PluginProblem(
        'MISSING_RESOURCE',
        'A referenced Figma layer or component is unavailable or unsupported.',
      );
    }
    return node;
  }

  async component(ref: ResourceRef): Promise<ComponentNode> {
    const node = await this.scene(
      ref,
      (item) => item.type === 'COMPONENT' || item.type === 'COMPONENT_SET',
    );
    if (node.type === 'COMPONENT_SET') return node.defaultVariant;
    return node as ComponentNode;
  }

  async source(ref: ResourceRef): Promise<CopySource> {
    return (await this.scene(ref, isCopySource)) as CopySource;
  }

  async loadFont(font: FontName): Promise<void> {
    const key = JSON.stringify(font);
    try {
      const promise = this.fonts.get(key) ?? figma.loadFontAsync(font);
      this.fonts.set(key, promise);
      await promise;
    } catch {
      throw new PluginProblem(
        'MISSING_FONT',
        `Figma could not load “${font.family} ${font.style}”. Make this font available in Figma or choose another font in the plan, then check again.`,
      );
    }
  }
}

export function orderedNodes(plan: Plan): PlanNode[] {
  const byParent = new Map<string | undefined, PlanNode[]>();
  for (const node of plan.nodes) {
    const siblings = byParent.get(node.parent) ?? [];
    siblings.push(node);
    byParent.set(node.parent, siblings);
  }
  const ordered: PlanNode[] = [];
  function visit(parent: string | undefined): void {
    for (const node of byParent.get(parent) ?? []) {
      ordered.push(node);
      visit(node.key);
    }
  }
  visit(undefined);
  return ordered;
}

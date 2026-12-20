import { nodeTree } from '../render/tree';

export const runMarker = 'rhonde-kit.run';

export function containsOnlyCreated(root: SceneNode, ids: ReadonlySet<string>): boolean {
  for (const { node } of nodeTree(root)) {
    if (!ids.has(node.id)) return false;
  }
  return true;
}

export class CreatedLayers {
  private readonly roots: SceneNode[] = [];
  private readonly ids = new Set<string>();

  constructor(readonly runId: string) {}

  add(root: SceneNode): void {
    this.roots.push(root);
    this.refresh(root);
    root.setPluginData(runMarker, this.runId);
  }

  refresh(root: SceneNode): void {
    for (const { node } of nodeTree(root)) this.ids.add(node.id);
  }

  allIds(): string[] {
    return [...this.ids];
  }

  rollback(): string[] {
    const remaining: string[] = [];
    for (const root of this.roots.slice().reverse()) {
      try {
        if (root.removed) continue;
        if (containsOnlyCreated(root, this.ids)) root.remove();
        else remaining.push(root.id);
      } catch {
        remaining.push(root.id);
      }
    }
    return remaining;
  }
}

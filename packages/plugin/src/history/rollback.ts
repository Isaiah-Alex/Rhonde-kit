import type { RunRecord } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';
import { nodeTree } from '../render/tree';
import { containsOnlyCreated, runMarker } from './ownership';

export type UndoTarget = { node: SceneNode; subtree: string[] };

function pageOf(node: BaseNode): PageNode | undefined {
  let parent: BaseNode | null = node;
  while (parent && parent.type !== 'PAGE') parent = parent.parent;
  return parent ?? undefined;
}

export async function undoTargets(run: RunRecord, page: PageNode): Promise<UndoTarget[]> {
  const ids = new Set(run.createdIds);
  const found = await Promise.all(run.createdIds.map((id) => figma.getNodeByIdAsync(id)));
  const marked = found.filter(
    (node): node is SceneNode =>
      node !== null &&
      node.type !== 'PAGE' &&
      node.type !== 'DOCUMENT' &&
      node.getPluginData(runMarker) === run.id &&
      pageOf(node)?.id === page.id,
  );
  const candidates = marked.filter((node) => containsOnlyCreated(node, ids));
  const candidateIds = new Set(candidates.map((node) => node.id));
  return candidates.flatMap((node) => {
    let parent = node.parent;
    while (parent) {
      if (candidateIds.has(parent.id)) return [];
      parent = parent.parent;
    }
    return [{ node, subtree: [...nodeTree(node)].map((item) => item.node.id).sort() }];
  });
}

export function undoSignature(targets: readonly UndoTarget[]): string {
  return JSON.stringify(targets.map(({ node, subtree }) => [node.id, subtree, node.name]));
}

export function removeUndoTargets(targets: readonly UndoTarget[], signature: string): Set<string> {
  const refreshed = targets.map(({ node }) => ({
    node,
    subtree: [...nodeTree(node)].map((item) => item.node.id).sort(),
  }));
  if (
    !refreshed.length ||
    refreshed.some(({ node }) => node.removed) ||
    undoSignature(refreshed) !== signature
  ) {
    throw new PluginProblem(
      'STALE_PREVIEW',
      'The generated layers changed. Review the undo again.',
    );
  }
  const removed = new Set<string>();
  for (const { node, subtree } of refreshed) {
    if (node.locked) continue;
    try {
      node.remove();
      for (const id of subtree) removed.add(id);
    } catch {
      // Other approved roots can still be removed and recorded in the run log.
    }
  }
  return removed;
}

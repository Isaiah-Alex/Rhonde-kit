export type TreeEntry = { node: SceneNode; path: number[] };

export function* nodeTree(root: SceneNode): Generator<TreeEntry> {
  const stack: TreeEntry[] = [{ node: root, path: [] }];
  while (stack.length) {
    const current = stack.pop();
    if (!current) break;
    yield current;
    if ('children' in current.node) {
      const children = current.node.children;
      for (let index = children.length - 1; index >= 0; index--) {
        const child = children[index];
        if (child) stack.push({ node: child, path: [...current.path, index] });
      }
    }
  }
}

export function nodeAtPath(root: SceneNode, path: readonly number[]): SceneNode | undefined {
  let target: SceneNode | undefined = root;
  for (const index of path)
    target = target && 'children' in target ? target.children[index] : undefined;
  return target;
}

interface TreeNode {
  id: string;
  parent_section_id: string | null;
  depth: number;
  order_index: number;
  [key: string]: unknown;
}

interface TreeNodeWithChildren<T extends TreeNode> extends TreeNode {
  children: TreeNodeWithChildren<T>[];
}

export function buildTree<T extends TreeNode>(
  flatNodes: T[]
): TreeNodeWithChildren<T>[] {
  const sorted = [...flatNodes].sort((a, b) => a.order_index - b.order_index);
  const nodeMap = new Map<string, TreeNodeWithChildren<T>>();
  const roots: TreeNodeWithChildren<T>[] = [];

  // Create nodes with children arrays
  for (const node of sorted) {
    nodeMap.set(node.id, { ...node, children: [] });
  }

  // Build hierarchy
  for (const node of sorted) {
    const treeNode = nodeMap.get(node.id)!;
    if (node.parent_section_id && nodeMap.has(node.parent_section_id)) {
      nodeMap.get(node.parent_section_id)!.children.push(treeNode);
    } else {
      roots.push(treeNode);
    }
  }

  return roots;
}

export function flattenTree<T extends TreeNode>(
  tree: TreeNodeWithChildren<T>[]
): T[] {
  const result: T[] = [];

  function walk(nodes: TreeNodeWithChildren<T>[]) {
    for (const node of nodes) {
      const { children, ...rest } = node;
      result.push(rest as unknown as T);
      walk(children);
    }
  }

  walk(tree);
  return result;
}

export function reindex<T extends TreeNode>(
  nodes: T[],
  startIndex: number = 0
): T[] {
  return nodes.map((node, i) => ({
    ...node,
    order_index: startIndex + i,
  }));
}

export function getAncestors<T extends TreeNode>(
  nodeId: string,
  nodes: T[]
): T[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const ancestors: T[] = [];
  let current = nodeMap.get(nodeId);

  while (current?.parent_section_id) {
    const parent = nodeMap.get(current.parent_section_id);
    if (parent) {
      ancestors.unshift(parent);
      current = parent;
    } else {
      break;
    }
  }

  return ancestors;
}

export function getDescendants<T extends TreeNode>(
  nodeId: string,
  nodes: T[]
): T[] {
  const children = nodes.filter((n) => n.parent_section_id === nodeId);
  const descendants: T[] = [...children];

  for (const child of children) {
    descendants.push(...getDescendants(child.id, nodes));
  }

  return descendants;
}

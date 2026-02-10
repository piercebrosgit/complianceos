import { describe, it, expect } from 'vitest';
import {
  buildTree,
  flattenTree,
  reindex,
  getAncestors,
  getDescendants,
} from '@/lib/utils/tree-utils';

interface MockSection {
  id: string;
  title: string;
  parent_section_id: string | null;
  order_index: number;
  depth: number;
}

const mockSections: MockSection[] = [
  { id: '1', title: 'Chapter 1', parent_section_id: null, order_index: 0, depth: 0 },
  { id: '2', title: 'Section 1.1', parent_section_id: '1', order_index: 1, depth: 1 },
  { id: '3', title: 'Section 1.2', parent_section_id: '1', order_index: 2, depth: 1 },
  { id: '4', title: 'Subsection 1.2.1', parent_section_id: '3', order_index: 3, depth: 2 },
  { id: '5', title: 'Chapter 2', parent_section_id: null, order_index: 4, depth: 0 },
  { id: '6', title: 'Section 2.1', parent_section_id: '5', order_index: 5, depth: 1 },
];

describe('buildTree', () => {
  it('builds a tree from flat sections', () => {
    const tree = buildTree(mockSections);
    expect(tree).toHaveLength(2); // 2 root nodes
    expect(tree[0].id).toBe('1');
    expect(tree[0].children).toHaveLength(2); // Section 1.1 and 1.2
    expect(tree[1].id).toBe('5');
    expect(tree[1].children).toHaveLength(1); // Section 2.1
  });

  it('handles nested children', () => {
    const tree = buildTree(mockSections);
    const section12 = tree[0].children![1]; // Section 1.2
    expect(section12.id).toBe('3');
    expect(section12.children).toHaveLength(1); // Subsection 1.2.1
    expect(section12.children![0].id).toBe('4');
  });

  it('returns empty array for empty input', () => {
    const tree = buildTree([]);
    expect(tree).toHaveLength(0);
  });

  it('handles single root node', () => {
    const tree = buildTree([
      { id: '1', title: 'Root', parent_section_id: null, order_index: 0, depth: 0 },
    ]);
    expect(tree).toHaveLength(1);
    expect(tree[0].children).toHaveLength(0);
  });
});

describe('flattenTree', () => {
  it('flattens a tree back to a flat list', () => {
    const tree = buildTree(mockSections);
    const flat = flattenTree(tree);
    expect(flat).toHaveLength(6);
  });

  it('preserves order', () => {
    const tree = buildTree(mockSections);
    const flat = flattenTree(tree);
    expect(flat[0].id).toBe('1');
    expect(flat[1].id).toBe('2');
    expect(flat[2].id).toBe('3');
    expect(flat[3].id).toBe('4');
    expect(flat[4].id).toBe('5');
    expect(flat[5].id).toBe('6');
  });

  it('returns empty array for empty tree', () => {
    expect(flattenTree([])).toHaveLength(0);
  });
});

describe('reindex', () => {
  it('assigns sequential order_index values', () => {
    const tree = buildTree(mockSections);
    const flat = flattenTree(tree);
    const reindexed = reindex(flat);
    for (let i = 0; i < reindexed.length; i++) {
      expect(reindexed[i].order_index).toBe(i);
    }
  });

  it('preserves existing depth values', () => {
    const tree = buildTree(mockSections);
    const flat = flattenTree(tree);
    const reindexed = reindex(flat);
    expect(reindexed[0].depth).toBe(0); // Chapter 1
    expect(reindexed[1].depth).toBe(1); // Section 1.1
    expect(reindexed[2].depth).toBe(1); // Section 1.2
    expect(reindexed[3].depth).toBe(2); // Subsection 1.2.1
    expect(reindexed[4].depth).toBe(0); // Chapter 2
    expect(reindexed[5].depth).toBe(1); // Section 2.1
  });

  it('supports custom start index', () => {
    const items = [
      { id: 'a', parent_section_id: null, order_index: 0, depth: 0 },
      { id: 'b', parent_section_id: null, order_index: 1, depth: 0 },
    ];
    const reindexed = reindex(items, 5);
    expect(reindexed[0].order_index).toBe(5);
    expect(reindexed[1].order_index).toBe(6);
  });
});

describe('getAncestors', () => {
  it('returns empty for root nodes', () => {
    const ancestors = getAncestors('1', mockSections);
    expect(ancestors).toHaveLength(0);
  });

  it('returns parent for depth-1 nodes', () => {
    const ancestors = getAncestors('2', mockSections);
    expect(ancestors).toHaveLength(1);
    expect(ancestors[0].id).toBe('1');
  });

  it('returns full ancestor chain for deeply nested nodes', () => {
    const ancestors = getAncestors('4', mockSections);
    expect(ancestors).toHaveLength(2);
    expect(ancestors.map((a) => a.id)).toContain('1');
    expect(ancestors.map((a) => a.id)).toContain('3');
  });

  it('returns empty for unknown ID', () => {
    const ancestors = getAncestors('unknown', mockSections);
    expect(ancestors).toHaveLength(0);
  });
});

describe('getDescendants', () => {
  it('returns all descendants of a node', () => {
    const descendants = getDescendants('1', mockSections);
    expect(descendants).toHaveLength(3); // 1.1, 1.2, 1.2.1
    expect(descendants.map((d) => d.id)).toContain('2');
    expect(descendants.map((d) => d.id)).toContain('3');
    expect(descendants.map((d) => d.id)).toContain('4');
  });

  it('returns empty for leaf nodes', () => {
    const descendants = getDescendants('2', mockSections);
    expect(descendants).toHaveLength(0);
  });

  it('returns direct children and their children', () => {
    const descendants = getDescendants('3', mockSections);
    expect(descendants).toHaveLength(1); // Only 1.2.1
    expect(descendants[0].id).toBe('4');
  });

  it('returns empty for unknown ID', () => {
    const descendants = getDescendants('unknown', mockSections);
    expect(descendants).toHaveLength(0);
  });
});

export interface SkillNavItem {
  id: string;
  title: string;
  path: string[];
}

export type SkillTreeNode =
  | { kind: 'group'; label: string; children: SkillTreeNode[] }
  | { kind: 'skill'; label: string; item: SkillNavItem };

/**
 * Builds a deterministic ordered navigation tree from flat skill items,
 * preserving the insertion order of groups and items.
 */
export function buildSkillTree(items: SkillNavItem[]): SkillTreeNode[] {
  const roots: SkillTreeNode[] = [];

  for (const item of items) {
    const segments = item.path.length > 0 ? item.path : [item.title];
    let level = roots;

    for (let i = 0; i < segments.length - 1; i++) {
      const label = segments[i];
      let group = level.find(
        (node): node is Extract<SkillTreeNode, { kind: 'group' }> =>
          node.kind === 'group' && node.label === label,
      );
      if (!group) {
        group = { kind: 'group', label, children: [] };
        level.push(group);
      }
      level = group.children;
    }

    level.push({
      kind: 'skill',
      label: segments[segments.length - 1],
      item,
    });
  }

  return roots;
}

/** Returns the hierarchical path for a skill ID, or an empty array if not found. */
export function findSkillPath(items: SkillNavItem[], id: string): string[] {
  const match = items.find((item) => item.id === id);
  return match ? [...match.path] : [];
}

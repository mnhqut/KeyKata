import { describe, expect, it } from 'vitest';
import { buildSkillTree, findSkillPath, type SkillNavItem } from './nav';

const SAMPLE_ITEMS: SkillNavItem[] = [
  { id: 'editor-text', title: 'Text editing', path: ['Editor'] },
  { id: 'latex', title: 'LaTeX formulas', path: ['LaTeX', 'Formulas'] },
  { id: 'latex-symbols', title: 'LaTeX symbols', path: ['LaTeX', 'Symbols'] },
  { id: 'typing-en', title: 'Typing EN', path: ['Typing', 'English'] },
  { id: 'typing-fr', title: 'Typing FR', path: ['Typing', 'French', 'Words'] },
  { id: 'typing-fr-accents', title: 'FR accents', path: ['Typing', 'French', 'Accents'] },
  { id: 'linear-algebra', title: 'Linear Algebra', path: ['Linear Algebra', 'Gaussian'] },
];

describe('buildSkillTree', () => {
  it('builds 1-level, 2-level, and 3-level nodes correctly', () => {
    const tree = buildSkillTree(SAMPLE_ITEMS);

    expect(tree).toEqual([
      { kind: 'skill', label: 'Editor', item: SAMPLE_ITEMS[0] },
      {
        kind: 'group',
        label: 'LaTeX',
        children: [
          { kind: 'skill', label: 'Formulas', item: SAMPLE_ITEMS[1] },
          { kind: 'skill', label: 'Symbols', item: SAMPLE_ITEMS[2] },
        ],
      },
      {
        kind: 'group',
        label: 'Typing',
        children: [
          { kind: 'skill', label: 'English', item: SAMPLE_ITEMS[3] },
          {
            kind: 'group',
            label: 'French',
            children: [
              { kind: 'skill', label: 'Words', item: SAMPLE_ITEMS[4] },
              { kind: 'skill', label: 'Accents', item: SAMPLE_ITEMS[5] },
            ],
          },
        ],
      },
      {
        kind: 'group',
        label: 'Linear Algebra',
        children: [
          { kind: 'skill', label: 'Gaussian', item: SAMPLE_ITEMS[6] },
        ],
      },
    ]);
  });

  it('preserves insertion order when items for the same group are interleaved', () => {
    const items: SkillNavItem[] = [
      { id: 'b1', title: 'B1', path: ['Beta', 'First'] },
      { id: 'a1', title: 'A1', path: ['Alpha', 'One'] },
      { id: 'b2', title: 'B2', path: ['Beta', 'Second'] },
      { id: 'top', title: 'Top', path: ['Top'] },
      { id: 'a2', title: 'A2', path: ['Alpha', 'Two'] },
    ];

    const tree = buildSkillTree(items);

    expect(tree.map((n) => n.label)).toEqual(['Beta', 'Alpha', 'Top']);
    const beta = tree[0];
    expect(beta.kind).toBe('group');
    if (beta.kind === 'group') {
      expect(beta.children.map((c) => c.label)).toEqual(['First', 'Second']);
    }
    const alpha = tree[1];
    expect(alpha.kind).toBe('group');
    if (alpha.kind === 'group') {
      expect(alpha.children.map((c) => c.label)).toEqual(['One', 'Two']);
    }
  });

  it('returns an empty array for empty input', () => {
    expect(buildSkillTree([])).toEqual([]);
  });
});

describe('findSkillPath', () => {
  it('returns the path copy for an existing skill id', () => {
    const path = findSkillPath(SAMPLE_ITEMS, 'typing-fr-accents');
    expect(path).toEqual(['Typing', 'French', 'Accents']);
    path.push('Mutated');
    expect(SAMPLE_ITEMS[5].path).toEqual(['Typing', 'French', 'Accents']);
  });

  it('returns an empty array when the skill id is not found', () => {
    expect(findSkillPath(SAMPLE_ITEMS, 'does-not-exist')).toEqual([]);
  });
});

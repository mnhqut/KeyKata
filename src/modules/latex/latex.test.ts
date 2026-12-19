import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { inputFromText, parseKeySpec } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { latex } from '.';
import { applyLatex } from './model';
import { normalise, sameLatex, tokenize } from './normalise';
import packYaml from './pack.yaml?raw';
import symbolsYaml from './symbols.yaml?raw';
import { renderPartial } from './render';

describe('normalise', () => {
  it.each([
    ['x^2', 'x^{2}'],
    ['x^2', 'x^{ 2 }'],
    ['\\frac{a}{b}', '\\frac a b'],
    ['\\sqrt{x}', '\\sqrt x'],
    ['\\lim_{x \\to 0}', '\\lim_{x\\to 0}'],
    ['{{a}}', 'a'],
    ['x \\le y', 'x \\leq y'],
    ['\\Bbb R', '\\mathbb{R}'],
  ])('%s ≡ %s', (a, b) => {
    expect(sameLatex(a, b)).toBe(true);
  });

  it.each([
    ['x^{22}', 'x^22'],
    ['\\alpha b', '\\alphab'],
    ['\\frac{a}{b}', '\\frac{b}{a}'],
    ['x_i', 'x^i'],
  ])('%s ≢ %s', (a, b) => {
    expect(sameLatex(a, b)).toBe(false);
  });

  it('keeps escaped braces and line breaks as single tokens', () => {
    expect(tokenize('\\{a\\} \\\\ b')).toEqual(['\\{', 'a', '\\}', '\\\\', 'b']);
    expect(normalise('{\\alpha}')).toEqual(['\\alpha']);
  });
});

describe('renderPartial', () => {
  it('renders a complete formula', () => {
    expect(renderPartial('\\frac{a}{b}')).toContain('katex');
  });

  it('falls back to the longest prefix that renders', () => {
    expect(renderPartial('x^{2')).toBe(renderPartial('x^{2}'));
    expect(renderPartial('x + \\fra')).toBe(renderPartial('x + '));
  });

  it('renders nothing for empty source', () => {
    expect(renderPartial('')).toBe('');
  });
});

describe('applyLatex', () => {
  it('types characters and deletes with Backspace', () => {
    const backspace = { chord: parseKeySpec('Backspace')[0], text: null };
    const typed = ['\\', 'p', 'i', 'x'].map(inputFromText).reduce(applyLatex, { source: '' });
    expect(applyLatex(typed, backspace)).toEqual({ source: '\\pi' });
  });
});

describe.each([
  ['formulas', packYaml, 250],
  ['symbols', symbolsYaml, 150],
])('latex %s pack', (_, yaml, size) => {
  const pack = loadPack(latex, yaml);

  it('loads its items', () => {
    expect(pack.items.length).toBeGreaterThanOrEqual(size);
  });

  it.each(pack.items.map((item) => [item.id, item] as const))('%s renders fully', (_, item) => {
    if (item.answer.kind !== 'text') throw new Error('latex items are text');
    const full = katex.renderToString(item.answer.text, { throwOnError: true, displayMode: true });
    expect(renderPartial(item.answer.text)).toBe(full);
  });
});

import { describe, expect, it } from 'vitest';
import { loadPack } from '../../core/pack';
import { latexText, sameDocSource } from '.';
import packYaml from './pack.yaml?raw';
import { render } from './render';

describe('render (document preview)', () => {
  it.each([
    ['\\section{Intro}', '<h3>Intro</h3>'],
    ['\\textbf{a \\emph{b}}', '<strong>a <em>b</em></strong>'],
    ['\\begin{itemize} \\item One \\item Two \\end{itemize}', '<ul><li> One </li><li> Two </li></ul>'],
    ['Fig.~\\ref{x}', 'Fig.&nbsp;<span class="chip">1</span>'],
    ['``a\'\' -- b --- c', '“a” – b — c'],
    ['50\\% \\& \\$', '50% &amp; $'],
  ])('%s', (source, html) => {
    expect(render(source)).toBe(html);
  });

  it('escapes text, so typed markup never becomes HTML', () => {
    expect(render('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(render('\\href{"><script>}{x}')).toBe('<a title="&quot;&gt;&lt;script&gt;">x</a>');
  });

  it('renders half-typed source as far as it goes', () => {
    expect(render('\\textbf{bo')).toBe('<strong>bo</strong>');
    expect(render('\\begin{enumerate} \\item A')).toBe('<ol><li> A</li></ol>');
    expect(render('area $\\pi r^')).toContain('katex');
  });
});

describe('sameDocSource', () => {
  it('loosens runs of whitespace only', () => {
    expect(sameDocSource('\\item  One ', '\\item One')).toBe(true);
    expect(sameDocSource('\\item One', '\\itemOne')).toBe(false);
  });
});

describe('latex-text pack', () => {
  const pack = loadPack(latexText, packYaml);

  it.each(pack.items.map((item) => [item.id, item] as const))('%s previews with known commands only', (_, item) => {
    if (item.answer.kind !== 'text') throw new Error('latex-text items are text');
    const html = render(item.answer.text);
    expect(html).not.toBe('');
    expect(html).not.toContain('class="unknown"');
  });
});

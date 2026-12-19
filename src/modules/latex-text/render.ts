import katex from 'katex';

/**
 * A small preview of LaTeX document markup (sections, emphasis, lists, references, math): enough to show what a
 * command does. Half-typed source renders as far as it goes; open groups and environments close at the end.
 */
const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c]);

const WRAP: Record<string, [string, string]> = {
  section: ['<h3>', '</h3>'],
  subsection: ['<h4>', '</h4>'],
  subsubsection: ['<h5>', '</h5>'],
  paragraph: ['<strong class="para">', '</strong> '],
  textbf: ['<strong>', '</strong>'],
  textit: ['<em>', '</em>'],
  emph: ['<em>', '</em>'],
  texttt: ['<code>', '</code>'],
  underline: ['<u>', '</u>'],
  textsc: ['<span class="sc">', '</span>'],
  textsuperscript: ['<sup>', '</sup>'],
  footnote: ['<sup class="note">', '</sup>'],
  caption: ['<figcaption>', '</figcaption>'],
  title: ['<h2 class="doc-title">', '</h2>'],
  author: ['<p class="doc-author">', '</p>'],
};
/** Commands whose argument is shown as a chip rather than typeset text. */
const CHIP: Record<string, (arg: string) => string> = {
  cite: () => '[1]',
  ref: () => '1',
  eqref: () => '(1)',
  label: (a) => `🏷 ${a}`,
  url: (a) => a,
  documentclass: (a) => `document class: ${a}`,
  usepackage: (a) => `package: ${a}`,
  includegraphics: (a) => `🖼 ${a}`,
};
const SYMBOL: Record<string, string> = {
  LaTeX: 'L<sup>A</sup>T<sub>E</sub>X',
  TeX: 'T<sub>E</sub>X',
  ldots: '…',
  dots: '…',
  today: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  newline: '<br>',
  centering: '',
  maketitle: '',
  par: '<br>',
  noindent: '',
};

function math(src: string, display: boolean): string {
  for (let end = src.length; end > 0; end--) {
    try {
      return katex.renderToString(src.slice(0, end), { throwOnError: true, displayMode: display });
    } catch {
      // Half-typed math: try a shorter prefix.
    }
  }
  return '';
}

class Parser {
  i = 0;
  constructor(private s: string) {}

  /** Reads a {…} group's raw text (or nothing if absent); an unclosed group runs to the end. */
  group(): string | null {
    while (this.s[this.i] === ' ') this.i++;
    if (this.s[this.i] !== '{') return null;
    let depth = 0;
    const start = this.i + 1;
    for (; this.i < this.s.length; this.i++) {
      if (this.s[this.i] === '\\') {
        this.i++;
        continue;
      }
      if (this.s[this.i] === '{') depth++;
      else if (this.s[this.i] === '}' && --depth === 0) return this.s.slice(start, this.i++);
    }
    return this.s.slice(start);
  }

  optional(): string | null {
    if (this.s[this.i] !== '[') return null;
    const end = this.s.indexOf(']', this.i);
    const text = this.s.slice(this.i + 1, end < 0 ? undefined : end);
    this.i = end < 0 ? this.s.length : end + 1;
    return text;
  }

  /** Raw source up to the matching \end{name} (or the end), leaving the cursor after it. */
  envBody(name: string): string {
    const re = new RegExp(`\\\\(begin|end)\\s*\\{${name.replace('*', '\\*')}\\}`, 'g');
    re.lastIndex = this.i;
    let depth = 1;
    for (let m = re.exec(this.s); m; m = re.exec(this.s)) {
      depth += m[1] === 'begin' ? 1 : -1;
      if (depth === 0) {
        const body = this.s.slice(this.i, m.index);
        this.i = re.lastIndex;
        return body;
      }
    }
    const body = this.s.slice(this.i);
    this.i = this.s.length;
    return body;
  }

  env(name: string): string {
    const opt = name === 'tabular' ? this.group() : null;
    const body = this.envBody(name);
    if (/^(equation|align|gather|multline)\*?$/.test(name)) return math(`\\begin{${name}}${body}\\end{${name}}`, true);
    switch (name) {
      case 'itemize':
      case 'enumerate':
      case 'description': {
        const tag = name === 'enumerate' ? 'ol' : 'ul';
        const items = body.split(/\\item\b/).slice(1);
        return `<${tag}>${items.map((it) => `<li>${render(it.replace(/^\s*\[([^\]]*)\]/, '\\textbf{$1} '))}</li>`).join('')}</${tag}>`;
      }
      case 'tabular': {
        const rows = body.split('\\\\').filter((r) => r.trim() || body.trim() === '');
        const cols = (opt ?? '').replace(/[^lcr]/g, '');
        return `<table>${rows.map((r) => `<tr>${r.split('&').map((c, k) => `<td class="${cols[k] ?? 'l'}">${render(c)}</td>`).join('')}</tr>`).join('')}</table>`;
      }
      case 'figure':
        return `<figure>${render(body)}</figure>`;
      case 'quote':
        return `<blockquote>${render(body)}</blockquote>`;
      case 'center':
        return `<div class="center">${render(body)}</div>`;
      case 'abstract':
        return `<div class="abstract"><strong>Abstract</strong> ${render(body)}</div>`;
      default:
        return `<div class="env">${render(body)}</div>`;
    }
  }

  command(): string {
    const name = /^\\([a-zA-Z]+\*?|.?)/.exec(this.s.slice(this.i))![1];
    this.i += name.length + 1;
    if (name.length <= 1) return name === '\\' ? '<br>' : escape(name);
    if (name === 'begin') return this.env(this.group() ?? '');
    if (name === 'end') {
      this.group();
      return '';
    }
    if (name === 'href') {
      const url = this.group() ?? '';
      return `<a title="${escape(url)}">${render(this.group() ?? '')}</a>`;
    }
    if (name === 'item') return '• ';
    const bare = name.replace('*', '');
    if (bare in WRAP) {
      const [open, close] = WRAP[bare];
      return open + render(this.group() ?? '') + close;
    }
    if (bare in CHIP) {
      this.optional();
      const arg = this.group() ?? '';
      const text = CHIP[bare](arg);
      return text ? `<span class="chip">${escape(text)}</span>` : '';
    }
    if (name in SYMBOL) {
      if (this.s.startsWith('{}', this.i)) this.i += 2;
      return SYMBOL[name];
    }
    return `<span class="unknown">\\${escape(name)}</span>`;
  }

  run(): string {
    let out = '';
    while (this.i < this.s.length) {
      const c = this.s[this.i];
      if (c === '\\') out += this.command();
      else if (c === '$') {
        const end = this.s.indexOf('$', this.i + 1);
        out += math(this.s.slice(this.i + 1, end < 0 ? undefined : end), false);
        this.i = end < 0 ? this.s.length : end + 1;
      } else if (c === '{') out += render(this.group() ?? '');
      else if (c === '}') this.i++;
      else if (c === '~') {
        out += '&nbsp;';
        this.i++;
      } else {
        const m = /^(---|--|``|''|[^\\${}~]+?(?=---|--|``|''|[\\${}~]|$))/.exec(this.s.slice(this.i))!;
        out += { '---': '—', '--': '–', '``': '“', "''": '”' }[m[1]] ?? escape(m[1]);
        this.i += m[1].length;
      }
    }
    return out;
  }
}

export function render(source: string): string {
  return new Parser(source).run();
}

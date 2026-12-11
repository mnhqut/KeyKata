import katex from 'katex';

function tryRender(source: string): string | null {
  try {
    return katex.renderToString(source, { throwOnError: true, displayMode: true });
  } catch {
    return null;
  }
}

function closeBraces(source: string): string {
  let open = 0;
  for (const c of source.replace(/\\[{}]/g, '')) {
    if (c === '{') open++;
    else if (c === '}' && open > 0) open--;
  }
  return source + '}'.repeat(open);
}

/** Half-typed source like `\frac{x^2` does not render: show the longest prefix that does (open groups auto-closed). */
export function renderPartial(source: string): string {
  for (let end = source.length; end > 0; end--) {
    const html = tryRender(closeBraces(source.slice(0, end)));
    if (html !== null) return html;
  }
  return '';
}

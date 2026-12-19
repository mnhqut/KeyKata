/** Splits LaTeX source into commands (`\frac`, `\{`, `\\`) and single characters; whitespace is dropped. */
export function tokenize(source: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i];
    if (c === '\\') {
      const command = /^\\([a-zA-Z]+|.?)/.exec(source.slice(i))![0];
      tokens.push(command);
      i += command.length;
      continue;
    }
    if (!/\s/.test(c)) tokens.push(c);
    i++;
  }
  return tokens;
}

/** Commands that render the same: either spelling is accepted. Keep in step with the pack generator. */
export const SYNONYMS: Record<string, string> = {
  '\\le': '\\leq',
  '\\ge': '\\geq',
  '\\ne': '\\neq',
  '\\rightarrow': '\\to',
  '\\gets': '\\leftarrow',
  '\\lbrace': '\\{',
  '\\rbrace': '\\}',
  '\\dots': '\\ldots',
  '\\wedge': '\\land',
  '\\vee': '\\lor',
  '\\Bbb': '\\mathbb',
};

/** Normalised form: whitespace ignored, braces around a single token removed and synonyms unified, so x^2 = x^{2}. */
export function normalise(source: string): string[] {
  const tokens = tokenize(source).map((t) => SYNONYMS[t] ?? t);
  for (let i = 0; i + 2 < tokens.length; ) {
    const single = tokens[i + 1] !== '{' && tokens[i + 1] !== '}';
    if (tokens[i] === '{' && single && tokens[i + 2] === '}') {
      tokens.splice(i, 3, tokens[i + 1]);
      i = Math.max(0, i - 1);
    } else i++;
  }
  return tokens;
}

export function sameLatex(a: string, b: string): boolean {
  const x = normalise(a);
  const y = normalise(b);
  return x.length === y.length && x.every((t, i) => t === y[i]);
}

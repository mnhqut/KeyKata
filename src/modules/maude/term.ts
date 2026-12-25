// No imports and only erasable types: Node runs this file as is from scripts/maude/build.mjs.

interface Op {
  name: string;
  /** Name split at its holes: `_+_` is [null, '+', null]. */
  pieces: (string | null)[];
  prec: number;
  assoc: boolean;
  comm: boolean;
  id: string | null;
}

export interface Signature {
  constants: Set<string>;
  ops: Op[];
}

/** Maude splits at spaces and around these characters only, so `0+s` is one token. */
const TOKEN = /[()[\]{},]|[^\s()[\]{},]+/g;
export const tokens = (text: string): string[] => text.match(TOKEN) ?? [];

function piecesOf(name: string, arity: number): (string | null)[] {
  if (!name.includes('_')) return [name, '(', ...Array.from({ length: 2 * arity - 1 }, (_, i) => (i % 2 ? ',' : null)), ')'];
  return name.split(/(_)/).flatMap((part) => (part === '_' ? [null] : tokens(part)));
}

/** Maude's defaults: 0 when closed on both sides, 15 for `s_`, 41 otherwise. */
function defaultPrec(pieces: (string | null)[]): number {
  const opensLeft = pieces[0] === null;
  const opensRight = pieces.at(-1) === null;
  if (!opensLeft && !opensRight) return 0;
  return !opensLeft && pieces.filter((p) => p === null).length === 1 ? 15 : 41;
}

const cache = new Map<string, Signature>();

/** Reads the operators from a module's source. Overloads of one name must have the same attributes. */
export function signature(module: string): Signature {
  const known = cache.get(module);
  if (known) return known;
  const sig: Signature = { constants: new Set(['true', 'false']), ops: [] };
  for (const [, names, args, attributes = ''] of module.matchAll(
    /\bops?\s+(.+?)\s+:\s+([^.]*?)->\s*[^\s[.]+\s*(?:\[([^\]]*)\])?\s*\./g,
  )) {
    const arity = args.split(/\s+/).filter(Boolean).length;
    for (const name of names.split(/\s+/)) {
      if (arity === 0) sig.constants.add(name);
      else if (!sig.ops.some((op) => op.name === name)) {
        const pieces = piecesOf(name, arity);
        const words = attributes.split(/\s+/);
        const after = (word: string) => (words.includes(word) ? words[words.indexOf(word) + 1] : null);
        sig.ops.push({
          name,
          pieces,
          prec: Number(after('prec') ?? defaultPrec(pieces)),
          assoc: words.includes('assoc'),
          comm: words.includes('comm'),
          id: after('id:'),
        });
      }
    }
  }
  cache.set(module, sig);
  return sig;
}

type Tree = { key: string; op: string | null; args: Tree[] };

/** Equal modulo assoc, comm and id: exactly when the keys are equal. */
function build(op: Op, args: Tree[]): Tree {
  let flat = op.assoc ? args.flatMap((a) => (a.op === op.name ? a.args : [a])) : args;
  if (op.id !== null) flat = flat.filter((a) => a.key !== op.id);
  if (op.id !== null && flat.length === 0) return { key: op.id, op: null, args: [] };
  if (op.id !== null && flat.length === 1) return flat[0];
  if (op.comm) flat = [...flat].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { key: `${op.name}(${flat.map((a) => a.key).join(' ')})`, op: op.name, args: flat };
}

/** A key shared by all spellings of the same term; null when it does not parse or has several readings. */
export function canonical(sig: Signature, text: string): string | null {
  const input = tokens(text);
  const memo = new Map<number, Map<string, { tree: Tree; prec: number }>>();

  function span(from: number, to: number) {
    const slot = from * (input.length + 1) + to;
    const known = memo.get(slot);
    if (known) return known;
    const found = new Map<string, { tree: Tree; prec: number }>();
    memo.set(slot, found);
    const add = (tree: Tree, prec: number) => {
      const old = found.get(tree.key);
      if (!old || prec < old.prec) found.set(tree.key, { tree, prec });
    };
    if (to - from === 1) {
      const token = input[from];
      if (sig.constants.has(token) || /^\d+$/.test(token)) add({ key: token, op: null, args: [] }, 0);
      return found;
    }
    if (input[from] === '(' && input[to - 1] === ')')
      for (const { tree } of span(from + 1, to - 1).values()) add(tree, 0);
    for (const op of sig.ops) fill(op, 0, from, to, [], (args) => add(build(op, args), op.prec));
    return found;
  }

  function fill(op: Op, piece: number, from: number, to: number, args: Tree[], done: (args: Tree[]) => void) {
    const left = op.pieces.length - piece;
    if (left === 0) {
      if (from === to) done(args);
      return;
    }
    if (to - from < left) return;
    const wanted = op.pieces[piece];
    if (wanted !== null) {
      if (input[from] === wanted) fill(op, piece + 1, from + 1, to, args, done);
      return;
    }
    // Only a hole at either end competes with its surroundings; inner holes are delimited.
    const limit = piece === 0 || left === 1 ? op.prec : Infinity;
    for (let end = left === 1 ? to : from + 1; end <= to - left + 1; end++)
      for (const { tree, prec } of span(from, end).values())
        if (prec <= limit) fill(op, piece + 1, end, to, [...args, tree], done);
  }

  if (input.length === 0) return null;
  const readings = [...span(0, input.length).keys()];
  return readings.length === 1 ? readings[0] : null;
}

const squeeze = (text: string) => text.replace(/\s/g, '');

/** Right except for missing spaces, which Maude needs: `0 +s 0`. */
export const lacksSpaces = (sig: Signature, typed: string, target: string): boolean =>
  squeeze(typed) === squeeze(target) && canonical(sig, typed) !== canonical(sig, target);

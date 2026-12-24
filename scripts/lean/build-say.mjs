// Builds src/modules/lean/say.yaml from say.src.txt: Lean checks every answer and every accepted alternative.
// Usage: node scripts/lean/build-say.mjs [--review pairs.md]   (needs Mathlib, see README; Node >= 22.18)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { toKeystrokes } from '../../src/modules/lean/input.ts';
import { canonical } from '../../src/modules/lean/term.ts';
import { runLean } from './lean.mjs';

const VERSION = '1';
const PROCESSES = 4;

/** Occurrences in Mathlib (December 2026) without comments, by regular expression (approximate). */
const MATHLIB_COUNTS = {
  eq: 158411, fun: 115544, imp: 112504, mem: 54840, forall: 51950, le: 44062, iff: 32462, pow: 28949, lt: 25671,
  ne: 20162, exists: 15196, and: 14341, interval: 14190, comp: 11375, subset: 9174, sum: 8712, nonempty: 7700,
  finite: 7464, inter: 5449, image: 5385, setbuilder: 5067, injective: 4948, max: 4814, card: 4812, not: 4689,
  continuous: 3972, dvd: 3506, or: 3408, compl: 3343, union: 3214, empty: 2818, notmem: 2701, surjective: 2696,
  disjoint: 2577, prime: 2087, abs: 2001, monotone: 1763, factorial: 1721, sqrt: 1604, mod: 1280, bijective: 1065,
  bdd: 964, gcd: 901, infinite: 848, strictmono: 824, antitone: 729, even: 710, odd: 641, coprime: 610,
  differentiable: 523, periodic: 382, greatest: 302, irrational: 292, issquare: 274, existsunique: 253,
};
const usefulness = (tag) => Math.round((100 * Math.log(MATHLIB_COUNTS[tag])) / Math.log(MATHLIB_COUNTS.eq));

const here = import.meta.dirname;
const problems = [];

function readSource(text) {
  const items = [];
  let tag, given = '', type = 'Prop';
  text.split('\n').forEach((line, i) => {
    const wrong = (why) => problems.push(`say.src.txt:${i + 1}: ${why}`);
    const field = /^ {2}([=+~?@]) (.+)$/.exec(line);
    if (line.trim() === '' || line.startsWith('//')) return;
    if (line.startsWith('# ')) {
      tag = line.slice(2);
      if (!(tag in MATHLIB_COUNTS)) wrong(`no Mathlib count for "${tag}"`);
    } else if (line.startsWith('given:')) given = line.slice(6).trim();
    else if (line.startsWith('type:')) type = line.slice(5).trim();
    else if (field) {
      const item = items.at(-1);
      if (field[1] === '=') item.lean = field[2];
      if (field[1] === '+') item.accept.push(field[2]);
      if (field[1] === '~') item.also.push(field[2]);
      if (field[1] === '?') item.hint = field[2];
      if (field[1] === '@') item.frame = field[2];
    } else {
      const head = /^([a-z0-9-]+) \| (.+)$/.exec(line);
      if (!head) return wrong(`cannot read: ${line}`);
      items.push({ id: `say.${tag}.${head[1]}`, tag, given, type, english: head[2], accept: [], also: [] });
    }
  });
  return items;
}

const items = readSource(readFileSync(join(here, 'say.src.txt'), 'utf8'));

const checks = [];
function check(item, what, line, onResult) {
  checks.push({ line, onResult: (result) => onResult(result, (why) => problems.push(`${item.id}: ${what}: ${why}`)) });
}
const mustPass = ({ error }, fail) => error && fail(error.split('\n').slice(0, 6).join('\n    '));

for (const item of items) {
  const relation = item.type === 'Prop' ? '↔' : '=';
  const equal = (a, b) => `example ${item.given} : ((${a} : ${item.type}) ${relation} (${b} : ${item.type})) := by same`;
  const seen = new Set();
  item.answers = [];
  for (const [kind, lean] of [['=', item.lean], ...item.accept.map((a) => ['+', a]), ...item.also.map((a) => ['~', a])]) {
    const form = canonical(lean);
    if (!form) {
      problems.push(`${item.id}: term.ts cannot read \`${lean}\``);
      continue;
    }
    if (seen.has(form.key)) problems.push(`${item.id}: \`${lean}\` is not needed, it equals an earlier answer`);
    seen.add(form.key);
    const answer = { kind, lean };
    item.answers.push(answer);
    check(item, `canonical form of \`${lean}\``, equal(lean, form.lean), mustPass);
    if (kind !== '=') check(item, `\`${item.lean}\` vs \`${lean}\``, equal(item.lean, lean), mustPass);
    if (form.types.length > 0) {
      const types = (text) => `example ${item.given} : True := by say_types (${text} : ${item.type})`;
      check(item, `types in \`${lean}\``, types(form.lean), (result, fail) => {
        mustPass(result, fail);
        answer.types = result.data;
        if (!result.error && result.data.length !== form.types.length) fail(`${result.data.length} binders in Lean`);
      });
      // Without annotations Lean may fail or pick other types; then the learner has to write them.
      check(item, 'types', types(form.key), ({ error, data }) => {
        answer.free = !error && JSON.stringify(data) === JSON.stringify(answer.types);
      });
    }
  }
  if (item.frame) {
    if (item.frame.split('▢').length !== 2) problems.push(`${item.id}: the frame needs one ▢`);
    const [, name, rest] = /^theorem (\S+) (.*)$/.exec(item.frame.replace('▢', item.lean));
    check(item, 'frame', `theorem say_${name}_${items.indexOf(item)} ${item.given} ${rest} := by sorry`, mustPass);
  }
}

const prelude = readFileSync(join(here, 'Say.lean'), 'utf8');
const size = Math.ceil(checks.length / PROCESSES);
const chunks = Array.from({ length: PROCESSES }, (_, i) => checks.slice(i * size, (i + 1) * size));
const results = await Promise.all(chunks.map((c) => runLean(prelude, c.map((x) => x.line), { mathlib: true })));
results.flat().forEach((result, i) => checks[i].onResult(result));

const ids = new Set();
for (const { id } of items) {
  if (ids.has(id)) problems.push(`${id}: used twice`);
  ids.add(id);
}
if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`${problems.length} problems`);
  process.exit(1);
}

/** Only what the matcher needs: the types, and `typed` when Lean cannot do without the written ones. */
const packAnswer = ({ lean, types, free }) => ({ lean, ...(types && { types }), ...(types && !free && { typed: true }) });
const pack = items.map((item) => {
  const of = (...kinds) => item.answers.filter((a) => kinds.includes(a.kind)).map(packAnswer);
  const also = of('~');
  return {
    id: item.id,
    usefulness: usefulness(item.tag),
    tags: [item.tag],
    input: toKeystrokes(item.lean),
    setup: {
      english: item.english,
      ...(item.given && { given: item.given }),
      ...(item.type !== 'Prop' && { type: item.type }),
      ...(item.hint && { hint: item.hint }),
      ...(item.frame && { frame: item.frame }),
      answers: of('=', '+'),
      ...(also.length > 0 && { also }),
    },
  };
});
const header = `# Generated by scripts/lean/build-say.mjs from scripts/lean/say.src.txt, checked with Lean and Mathlib. Do not edit by hand.
# input = the keys to press. answers = accepted (the first is the taught one). also = same meaning, other vocabulary.
# types = types of the bound variables, as inferred by Lean; typed = the written ones are required.
# usefulness = log of how often the item's main idea occurs in Mathlib.
`;
writeFileSync(join(here, '../../src/modules/lean/say.yaml'), header + stringify({ version: VERSION, items: pack }, { lineWidth: 0 }));

const review = process.argv.indexOf('--review');
if (review > 0) {
  const lines = ['# Say it in Lean: pairs to review', '', `${items.length} items. Lean checked that each answer is valid; only a person can check that it says what the English says.`];
  let context;
  for (const item of items) {
    const now = `## ${item.tag}: \`${item.given || 'nothing given'}\`${item.type === 'Prop' ? '' : `, answers of type \`${item.type}\``}`;
    if (now !== context) lines.push('', (context = now), '');
    lines.push(`- [ ] **${item.english}** (${item.id.split('.').at(-1)})  `);
    lines.push(`  \`${item.lean}\`${item.hint ? `, hint: ${item.hint}` : ''}`);
    if (item.frame) lines.push(`  in \`${item.frame}\``);
    for (const a of item.accept) lines.push(`  - accepted: \`${a}\``);
    for (const a of item.also) lines.push(`  - same meaning, other words: \`${a}\``);
  }
  writeFileSync(process.argv[review + 1], lines.join('\n') + '\n');
}
console.log(`${pack.length} items, ${checks.length} checks in Lean`);

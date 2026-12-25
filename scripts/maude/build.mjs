// Builds the Maude packs in src/modules/maude/ from the sources in this folder: Maude computes every answer.
// Usage: node scripts/maude/build.mjs [reach|rewrite|match ...] [--list]   (needs Maude 3.5 and Node >= 22.18)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';
import { canonical, signature } from '../../src/modules/maude/term.ts';
import { mapParallel, readGraph, readMatchers, readResult, readSort, readTrace, runMaude } from './maude.mjs';

const MAX_STATES = 60;
const here = import.meta.dirname;
const out = join(here, '../../src/modules/maude');

const sources = ['modules.maude', 'match.modules.maude'].map((file) => readFileSync(join(here, file), 'utf8')).join('\n');
const modules = new Map([...sources.matchAll(/^f?mod (\S+) is\n[\s\S]*?^endf?m$/gm)].map((m) => [m[1], m[0]]));

const check = (ok, why) => {
  if (!ok) throw new Error(why);
};

/** Maude's plain and fully parenthesised printing of the same terms must read the same in the app's parser. */
function checkTerms(module, plain, parenthesised) {
  const sig = signature(module);
  check(plain.length === parenthesised.length, 'the two printings differ in length');
  plain.forEach((term, i) => {
    const key = canonical(sig, term);
    check(key !== null, `the app cannot read \`${term}\``);
    check(key === canonical(sig, parenthesised[i]), `the app reads \`${term}\` differently from Maude: ${parenthesised[i]}`);
  });
}

const packGraph = ({ states, arcs }) => ({ states, arcs: arcs.map((a) => a.map(({ label, to }) => `${label} ${to}`).join(', ')) });

async function exploreGraph(module, sort, start) {
  const search = (paren) =>
    runMaude(`${module}\nset print with parentheses ${paren} .\nsearch ${start} =>* ANY:[${sort}] .\nshow search graph .`);
  const [plain, parenthesised] = (await Promise.all([search('off'), search('on')])).map(readGraph);
  check(plain.states.length <= MAX_STATES, `${plain.states.length} states, more than ${MAX_STATES}`);
  checkTerms(module, plain.states, parenthesised.states);
  const keys = plain.states.map((s) => canonical(signature(module), s));
  check(new Set(keys).size === keys.length, 'two states read the same in the app');
  for (const arc of plain.arcs.flat()) check(arc.label, 'a rule has no label');
  return plain;
}

const firstSort = (module) => /\bsorts? ([^\s.]+)/.exec(module)[1];

function shortestPath(graph, goals) {
  const seen = new Map([[0, []]]);
  for (const [at, path] of seen) {
    if (goals.includes(at)) return path;
    for (const arc of graph.arcs[at]) if (!seen.has(arc.to)) seen.set(arc.to, [...path, arc]);
  }
  throw new Error('no goal is reachable');
}

async function reach(item, module) {
  const { start, arrow, goal } = item;
  const graph = await exploreGraph(module, firstSort(module), start);
  const labels = [...module.matchAll(/\bc?rl \[([^\]]+)\]/g)].map((m) => m[1]);
  for (const a of labels) for (const b of labels) check(a === b || !b.startsWith(a), `label ${a} starts label ${b}`);
  graph.arcs.forEach((arcs, i) =>
    check(new Set(arcs.map((a) => a.label)).size === arcs.length, `one label leads to several states from \`${graph.states[i]}\``),
  );
  const found = await runMaude(`${module}\nsearch ${start} ${arrow} ${goal} .`);
  const goals = [...found.matchAll(/^Solution \d+ \(state (\d+)\)$/gm)].map((m) => Number(m[1]));
  check(goals.length > 0, 'the goal is not reachable');
  check(!goals.includes(0), 'the start is already a goal');
  const path = shortestPath(graph, [...new Set(goals)]);
  return {
    input: path.map((a) => a.label).join(' '),
    setup: { module, start, arrow, goal, graph: packGraph(graph), goals: [...new Set(goals)] },
    note: `${graph.states.length} states, ${path.length} steps`,
  };
}

/** The same module with its equations as rules, so that `search` finds every order of applying them. */
function asRules(module) {
  check(!module.includes('owise'), 'owise has no meaning for rules: use kind result or rule');
  return module
    .replace(/^fmod /, 'mod ')
    .replace(/endfm$/, 'endm')
    .replace(/\b(c?)eq (\[[^\]]+\] : .*?) = /g, '$1rl $2 => ');
}

async function rewrite(item, module) {
  const { term, kind } = item;
  const trace = 'set trace on .\nset trace whole on .\nset trace substitution off .\nset trace condition off .';
  const [traced, parenthesised] = await Promise.all([
    runMaude(`${module}\n${trace}\nred ${term} .`),
    runMaude(`${module}\nset print with parentheses on .\nred ${term} .`),
  ]);
  const steps = readTrace(traced);
  const result = readResult(traced);
  check(steps.length > 0, 'no equation applies');
  checkTerms(module, [result], [readResult(parenthesised)]);
  const base = { module, term, kind };
  if (kind === 'result') return { input: result, setup: base, note: `${steps.length} steps` };
  if (kind === 'rule') {
    check(steps[0].label, 'the first equation has no label');
    return { input: steps[0].label, setup: base, note: steps.map((s) => s.label ?? 'built-in').join(' ') };
  }
  const graph = await exploreGraph(asRules(module), readSort(traced), term);
  const same = (a, b) => canonical(signature(module), a) === canonical(signature(module), b);
  const finals = graph.states.filter((_, i) => graph.arcs[i].length === 0);
  check(finals.length === 1 && same(finals[0], result), `the results differ by order: ${finals.join(' | ')}`);
  const path = [0];
  for (const { label, after } of steps) {
    const next = graph.arcs[path.at(-1)].find((a) => a.label === label && same(graph.states[a.to], after));
    check(next, `Maude's step ${label} to \`${after}\` is not in the graph`);
    path.push(next.to);
  }
  return {
    input: path.slice(1).map((i) => graph.states[i]).join('\n'),
    setup: { ...base, graph: packGraph(graph) },
    note: `${steps.length} steps, ${graph.states.length} states`,
  };
}

async function match(item, module) {
  const { pattern, subject } = item;
  const run = (paren) => runMaude(`${module}\nset print with parentheses ${paren} .\nmatch ${pattern} <=? ${subject} .`);
  const [plain, parenthesised] = (await Promise.all([run('off'), run('on')])).map(readMatchers);
  checkTerms(module, plain.flatMap(Object.values), parenthesised.flatMap(Object.values));
  const sig = signature(module);
  const asKey = (m) => JSON.stringify(Object.entries(m).map(([name, value]) => [name, canonical(sig, value)]));
  check(new Set(plain.map(asKey)).size === plain.length, 'two matches read the same in the app');
  return { matchers: plain, setup: { module, pattern, subject, matchers: plain }, note: `${plain.length} matches` };
}

const substitution = (m) =>
  Object.entries(m)
    .map(([name, value]) => `${name} <- ${value}`)
    .join(' ; ');

const MAX_TO_FIND = 4;
const PACKS = {
  reach: { compute: reach, packs: [{ file: 'reach' }] },
  rewrite: { compute: rewrite, packs: [{ file: 'rewrite' }] },
  match: {
    compute: match,
    packs: [
      { file: 'count', input: (r) => String(r.matchers.length) },
      {
        file: 'match',
        input: (r) => r.matchers.map(substitution).join('\n'),
        only: (r, item) => item.find !== false && r.matchers.length > 0 && r.matchers.length <= MAX_TO_FIND,
      },
    ],
  },
};

const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
let failed = false;
for (const name of wanted.length > 0 ? wanted : Object.keys(PACKS)) {
  const { compute, packs } = PACKS[name];
  const { version, usefulness, items } = parse(readFileSync(join(here, `${name}.src.yaml`), 'utf8'));
  const problems = [];
  const built = await mapParallel(items, async (item) => {
    try {
      check(modules.has(item.module), `no module ${item.module}`);
      check(usefulness[item.tag] !== undefined, `no usefulness for tag ${item.tag}`);
      return { item, ...(await compute(item, modules.get(item.module))) };
    } catch (error) {
      problems.push(`${name} ${item.id}: ${error.message}`);
    }
  });
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    failed = true;
    continue;
  }
  for (const { file, input, only } of packs) {
    const kept = built.filter((r) => !only || only(r, r.item));
    const pack = kept.map((r) => ({
      id: `maude.${file}.${r.item.id}`,
      usefulness: usefulness[r.item.tag],
      tags: [r.item.tag],
      input: input ? input(r) : r.input,
      explain: r.item.hint,
      setup: r.setup,
    }));
    const header = `# Generated by scripts/maude/build.mjs from ${name}.src.yaml and the modules next to it; answers computed by Maude. Do not edit by hand.\n`;
    writeFileSync(join(out, `${file}.yaml`), header + stringify({ version, items: pack }, { lineWidth: 0 }));
    console.log(`${file}: ${pack.length} items`);
  }
  if (args.includes('--list')) for (const r of built) console.log(`  ${r.item.id} [${r.item.module}] ${r.note}`);
}
if (failed) process.exit(1);

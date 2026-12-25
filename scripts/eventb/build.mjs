// Builds the Event-B packs in src/modules/eventb/ from the *.src.yaml files and models/ in this folder.
// Rodin generates and proves the obligations; a small evaluator (src/modules/eventb/eval.ts) finds the counterexamples.
// Usage: node scripts/eventb/build.mjs [po|goal|break|fix|say|glue ...] [--list]   (needs rossi, rodin-headless, eventb-animate, Node >= 22.18)
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { parse, stringify } from 'yaml';
import { compare, judge, sameFormula } from '../../src/modules/eventb/check.ts';
import { thin } from '../../src/modules/eventb/states.ts';
import { freeNames, isPredicate } from '../../src/modules/eventb/term.ts';
import {
  applyEdits,
  check,
  components,
  counterexample,
  editLine,
  envOf,
  findStates,
  formula,
  key,
  joinComponents,
  loadModel,
  onlyEvent,
  parseFormula,
  runnable,
  sequentScope,
  showNames,
  typedForm,
  worldOf,
} from './model.mjs';
import { cached, dump, prove } from './rodin.mjs';

const run = promisify(execFile);
const here = import.meta.dirname;
const out = join(here, '../../src/modules/eventb');
const MAX_LISTED = 120;
const MAX_INVARIANT_STATES = 400;
const MAX_GRAPH = 60;

const labelOf = (at) => at.split('/').at(-1);

/** The model of an item with its edits, and what it shows of it. */
function modelOf(item) {
  const model = loadModel(item.model);
  const text = applyEdits(model.text, item.edits);
  const all = components(text);
  if (item.show) for (const name of item.show) check(all.some(([n]) => n === name), `no component ${name} to show`);
  const shownOf = (t) => joinComponents(components(t).filter(([name]) => !item.show || item.show.includes(name)));
  return { ...model, original: model.text, text, shownOf };
}

const obligations = (proved) => Object.entries(proved).flatMap(([component, pos]) => pos.map((po) => ({ component, ...po })));
const lastMachine = (text) => components(text).filter(([, c]) => /^machine/i.test(c)).at(-1)[0];

function allProved(proved, what) {
  const open = obligations(proved).filter((po) => !po.proved);
  check(open.length === 0, `${what}: Rodin does not prove ${open.map((po) => `${po.component} ${po.name}`).join(', ')}`);
}

/** Name the PO: one edit makes exactly one obligation fail. */
const po = {
  models: (item) => [modelOf(item).original, modelOf(item).text],
  async compute(item, [original, edited]) {
    const model = modelOf(item);
    allProved(original, 'the model before the edits');
    const world = worldOf(await dump(model.text), model);
    const shown = obligations(edited).filter((o) => !item.show || item.show.includes(o.component));
    const open = obligations(edited).filter((o) => !o.proved);
    check(open.length === 1, `${open.length} obligations fail, not 1: ${open.map((o) => `${o.name} (${o.goal})`).join(', ')}`);
    check(shown.some((o) => o.component === open[0].component), `${open[0].name} fails in ${open[0].component}, which is not shown`);
    const component = open[0].component;
    const counter = counterexample(open[0], world);
    check(counter !== null, `${open[0].name} is not proved, but no small counterexample exists: is it really false?`);
    const names = shown.filter((o) => o.component === component).map((o) => o.name);
    return {
      input: open[0].name,
      setup: { model: model.shownOf(model.text), machine: component, obligations: names, goal: typedForm(open[0].goal), counter },
      note: `${open[0].name}: ${open[0].goal}   when ${counter}`,
    };
  },
};

/** Write the goal: what one obligation asks to prove. */
const goal = {
  models: (item) => [modelOf(item).text],
  async compute(item, [proved]) {
    const model = modelOf(item);
    const machine = item.machine ?? lastMachine(model.text);
    const found = proved[machine]?.find((o) => o.name === item.po);
    check(found, `${machine} has no obligation ${item.po}, only ${proved[machine]?.map((o) => o.name).join(', ')}`);
    const world = worldOf(await dump(model.text), model);
    const scope = sequentScope(found, world);
    const input = typedForm(found.goal);
    check(sameFormula(input, found.goal), `cannot type ${found.goal}`);
    for (const other of item.reject ?? []) check(!sameFormula(other, input), `${other} should be rejected`);
    const parts = components(model.text);
    const event = item.po.split('/').length === 3 ? item.po.split('/')[0] : null;
    const shown = event ? joinComponents(onlyEvent(parts, machine, event)) : model.shownOf(model.text);
    return { input, setup: { model: shown, machine, obligation: item.po, scope }, note: input };
  },
};

const animate = (text) =>
  cached('animate', text, async () => {
    const folder = mkdtempSync(join(tmpdir(), 'keykata-animate-'));
    try {
      writeFileSync(join(folder, 'model.eventb'), text);
      await run('rossi', ['export', join(folder, 'model.eventb'), '--build', '--output', join(folder, 'model.zip')]);
      try {
        await run('eventb-animate', ['--no-deadlock', '--time-limit', '20', join(folder, 'model.zip')], { cwd: folder });
        return { violated: false };
      } catch (error) {
        const text = `${error.stdout}${error.stderr}`;
        check(/Invariant violation found/.test(text), `eventb-animate: ${text.slice(0, 400)}`);
        return { violated: true };
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

function shortestPath(arcs, goals) {
  const seen = new Map([[0, []]]);
  for (const [at, path] of seen) {
    if (goals.includes(at)) return path;
    for (const arc of arcs[at]) if (!seen.has(arc.to)) seen.set(arc.to, [...path, arc]);
  }
  throw new Error('no state breaks an invariant');
}

/** Break it: events that lead to a state where an invariant is false. */
const breaks = {
  models: (item) => [modelOf(item).original],
  async compute(item, [original]) {
    allProved(original, 'the model before the edits');
    const model = modelOf(item);
    const checked = await dump(model.text);
    const world = worldOf(checked, model);
    const machine = runnable(checked, lastMachine(model.text), world);
    const constants = findStates(world, machine.constants, machine.axioms);
    check(constants.length === 1, `the axioms allow ${constants.length} values for the constants, not 1`);
    const initial = machine.initial(constants[0]);
    check(initial.length === 1, 'the initialisation is not deterministic');
    const invariants = machine.invariants.map((i) => ({ ...i, ...formula(i.text, world, machine.names) }));
    const states = [initial[0]];
    const index = new Map([[JSON.stringify(initial[0]), 0]]);
    const arcs = [];
    const broken = [];
    for (let i = 0; i < states.length; i++) {
      broken[i] = invariants.filter((inv) => inv.holds(envOf(world, machine.names, states[i])) !== true).map((inv) => inv.label);
      arcs[i] = [];
      if (broken[i].length > 0) continue;
      for (const [label, next] of machine.steps(states[i])) {
        const id = JSON.stringify(next);
        if (!index.has(id)) index.set(id, states.push(next) - 1);
        check(!arcs[i].some((a) => a.label === label), `${label} has several results in ${showNames(machine.names, states[i])}`);
        arcs[i].push({ label, to: index.get(id) });
      }
      check(states.length <= MAX_GRAPH, `more than ${MAX_GRAPH} states`);
    }
    const goals = broken.flatMap((labels, i) => (labels.length > 0 ? [i] : []));
    const path = shortestPath(arcs, goals);
    check(path.length > 0, 'the start already breaks an invariant');
    check((await animate(model.text)).violated, 'ProB finds no broken invariant');
    const variables = Object.keys(machine.constants).length;
    const labels = [...new Set(arcs.flat().map((a) => a.label))];
    for (const a of labels) for (const b of labels) check(a === b || !b.startsWith(a), `label ${a} starts label ${b}`);
    return {
      input: path.map((a) => a.label).join(' '),
      setup: {
        model: model.shownOf(model.text),
        graph: {
          states: states.map((s) => showNames(machine.variables, s.slice(variables))),
          arcs: arcs.map((a) => a.map(({ label, to }) => `${label} ${to}`).join('; ')),
        },
        broken: Object.fromEntries(goals.map((i) => [i, broken[i].join(', ')])),
      },
      note: `${path.map((a) => a.label).join(' ')}   → ${showNames(machine.variables, states[path.at(-1).to].slice(variables))} breaks ${broken[path.at(-1).to]}; ${states.length} states`,
    };
  },
};

function hole(item) {
  const model = modelOf(item);
  let reference = null;
  const holed = editLine(model.text, item.hole, (f) => ((reference = f), 'true'));
  const shown = editLine(model.text, item.hole, () => '▢');
  return { model, reference, holed, shown };
}

const alternatives = (item) => {
  const { model } = hole(item);
  return (item.accept ?? []).map((other) => editLine(model.text, item.hole, () => other));
};

const pack = (world, names, states) => ({ ...world, names, states: states.map((s) => JSON.stringify(s)) });

function guardRule(item, machineObligations, world) {
  const [, event] = item.hole.split('/');
  const own = machineObligations.filter((o) => o.name.startsWith(`${event}/`));
  const names = Object.assign({}, ...own.map((o) => sequentScope(o, world).names));
  const states = findStates(world, names, own.reduce((a, b) => (b.given.length < a.length ? b.given : a), own[0].given));
  const goals = own.map((o) => ({ name: o.name, ...formula(o.goal, world, names) }));
  const failing = states.map((s) => goals.find((g) => g.holds(envOf(world, names, s)) !== true)?.name ?? null);
  const some = (wanted) => thin(states.flatMap((_, i) => ((failing[i] !== null) === wanted ? [i] : [])), MAX_LISTED);
  const kept = [...some(true), ...some(false)];
  return {
    kind: 'guard',
    scope: { ...world, names, states: kept.map((i) => states[i]) },
    allow: kept.flatMap((i, at) => (failing[i] === null ? [at] : [])),
    forbid: kept.flatMap((i, at) => (failing[i] === null ? [] : [[at, failing[i]]])),
    steps: [],
  };
}

function invariantRule(item, checked, machineObligations, world) {
  const label = labelOf(item.hole);
  const machineName = item.hole.split('/')[0];
  const machine = runnable(checked, machineName, world);
  const { names } = machine;
  const others = machine.invariants.filter((i) => !i.theorem && !(i.label === label && i.inherited === null)).map((i) => i.text);
  const states = findStates(world, names, [...machine.axioms, ...others]);
  check(states.length <= MAX_INVARIANT_STATES, `${states.length} states, more than ${MAX_INVARIANT_STATES}: use a smaller world`);
  const index = new Map(states.map((s, i) => [key(s), i]));
  const at = (state) => {
    if (!index.has(key(state))) index.set(key(state), states.push(state) - 1);
    return index.get(key(state));
  };
  const size = states.length;
  const forbid = new Map();
  for (const o of machineObligations) {
    if (o.name === `INITIALISATION/${label}/INV` || o.name.endsWith(`/${label}/INV`)) continue;
    const scope = sequentScope(o, world);
    if (o.name.startsWith('INITIALISATION/')) continue;
    const goalAt = formula(o.goal, world, { ...names, ...scope.names });
    const all = { ...names, ...scope.names };
    for (const s of findStates(world, all, [...o.given, ...others]))
      if (goalAt.holds(envOf(world, all, s)) !== true) {
        const i = at(s.slice(0, Object.keys(names).length));
        if (!forbid.has(i)) forbid.set(i, o.name);
      }
  }
  const allow = new Set();
  for (const constants of findStates(world, machine.constants, machine.axioms)) for (const s of machine.initial(constants)) allow.add(at(s));
  const steps = new Map();
  for (let i = 0; i < size; i++)
    for (const [event, next] of machine.steps(states[i])) if (!forbid.has(i)) steps.set(`${i} ${at(next)}`, [i, at(next), event]);
  return { kind: 'invariant', scope: { ...world, names, states }, allow: [...allow], forbid: [...forbid], steps: [...steps.values()].filter(([a, b]) => a !== b) };
}

const packRule = (rule) => ({
  kind: rule.kind,
  scope: { ...rule.scope, states: rule.scope.states.map((s) => JSON.stringify(s)) },
  allow: rule.allow.join(' '),
  forbid: rule.forbid.map(([i, name]) => `${i} ${name}`),
  steps: rule.steps.map(([a, b, event]) => `${a} ${b} ${event}`),
});

/** Fix the model, Glue it: a condition that makes every obligation hold again. */
const fix = {
  models: (item) => [hole(item).model.text, hole(item).holed, ...alternatives(item)],
  async compute(item, [whole, holed, ...others]) {
    const { model, reference, holed: holedText, shown } = hole(item);
    allProved(whole, 'the complete model');
    const machineName = item.hole.split('/')[0];
    const failing = obligations(holed).filter((o) => !o.proved);
    check(failing.length > 0, 'nothing fails without the missing condition');
    const checked = await dump(holedText);
    const world = worldOf(checked, model);
    // Rodin may fail to prove a correct variant by itself, so only one with a counterexample is wrong.
    others.forEach((o, i) => {
      for (const po of obligations(o).filter((p) => !p.proved)) {
        const counter = counterexample(po, world);
        check(counter === null, `with ${item.accept[i]}: ${po.name} fails when ${counter}`);
      }
    });
    const rule =
      item.hole.split('/').length === 3
        ? guardRule(item, holed[machineName], world)
        : invariantRule(item, checked, holed[machineName], world);
    check(rule.forbid.length > 0, 'no small state fails without the missing condition');
    check(rule.allow.length > 0, 'no state is allowed');
    for (const good of [reference, ...(item.accept ?? [])]) {
      const verdict = judge(rule, good);
      check(verdict.ok, `${good} should be accepted: ${verdict.note}`);
    }
    for (const wrong of item.reject ?? []) {
      const verdict = judge(rule, wrong);
      check(!verdict.ok, `${wrong} should be rejected`);
      check(verdict.note, `${wrong} is rejected without a reason: is it complete?`);
    }
    return {
      input: typedForm(reference),
      setup: { model: model.shownOf(shown), failing: failing.map((o) => o.name), rule: packRule(rule) },
      note: `${reference}   fails without it: ${failing.map((o) => o.name).join(', ')}; ${rule.scope.states.length} states, ${rule.steps.length} steps`,
    };
  },
};

/** A machine that declares what an item of Say gives, with its answers as invariants, values or events, so that Rossi checks them. */
function sayModel(given, answers) {
  const { sets = [], constants = {}, variables = {}, assume = [] } = given;
  const list = (word, items) => (items.length ? `${word} ${items.join(' ')}\n` : '');
  const typed = (entries, prefix) => Object.entries(entries).map(([n, t], i) => `  @${prefix}${i} ${n} : ${t}`);
  const isConstant = (a) => [...freeNames(parseFormula(a))].every((n) => !(n in variables));
  const lines = { invariants: [], events: [] };
  answers.forEach((answer, i) => {
    const term = parseFormula(answer);
    check(!(term instanceof SyntaxError), `${answer}: ${term.message}`);
    if (term.op.startsWith('BECOMES')) lines.events.push(`  event e${i}\n    then\n      @a${i} ${answer}\n  end`);
    else lines.invariants.push(`  theorem @t${i} ${isPredicate(term) ? answer : `(${answer}) = (${answer})`}`);
  });
  const init = Object.keys(variables).map((v, i) => `      @i${i} ${v} :| true`);
  return [
    `context C0\n${list('sets', sets)}${list('constants', Object.keys(constants))}axioms\n${[...typed(constants, 'c'), ...assume.filter(isConstant).map((a, i) => `  @g${i} ${a}`), '  @c true'].join('\n')}\nend`,
    `machine M0 sees C0\n${list('variables', Object.keys(variables))}invariants\n${[...typed(variables, 'v'), ...assume.filter((a) => !isConstant(a)).map((a, i) => `  @g${i} ${a}`), '  @g true', ...lines.invariants].join('\n')}\nevents\n  event INITIALISATION\n${init.length ? `    then\n${init.join('\n')}\n` : ''}  end\n${lines.events.join('\n')}\nend`,
  ].join('\n\n');
}

/** Say it in Event-B: a sentence, what is declared, and the formula. */
const say = {
  models: () => [],
  async compute(item, _, { worlds }) {
    const given = worlds[item.world];
    check(given, `no world ${item.world}`);
    const answers = [item.answer, ...(item.accept ?? [])];
    const checked = await dump(sayModel(given, [...answers, ...(item.reject ?? [])]));
    const world = worldOf(checked, { ints: given.ints ?? [-1, 4], size: given.size ?? 3 });
    const machine = runnableNames(checked);
    const assume = [
      ...Object.entries({ ...given.constants, ...given.variables }).map(([n, t]) => `${n} : ${t}`),
      ...(given.assume ?? []),
    ];
    const scope = { ...world, names: machine, given: assume };
    const live = { ...world, names: machine, states: thin(findStates(world, machine, assume)) };
    check(live.states.length > 1, 'only one state');
    for (const good of answers) {
      const verdict = compare(live, item.answer, good);
      check(verdict.ok, `${good} should be accepted: ${verdict.note}`);
    }
    for (const wrong of item.reject ?? []) check(!compare(live, item.answer, wrong).ok, `${wrong} should be rejected`);
    check((item.reject ?? []).length > 0, 'needs a wrong answer in `reject`');
    const shown = [...(given.sets ?? []).map((s) => `${s} is a set`), ...(item.given ?? assume), ...(given.meaning ? [given.meaning] : [])];
    return {
      input: typedForm(item.answer),
      setup: { english: item.english, given: shown, scope },
      note: `${item.english}   ${typedForm(item.answer)}; ${live.states.length} states`,
    };
  },
};

const runnableNames = (checked) => ({
  ...Object.fromEntries(checked.contexts.flatMap((c) => c.constants).map((c) => [c.name, c.type])),
  ...Object.fromEntries(checked.machines[0].variables.map((v) => [v.name, v.type])),
});

const HINT_FIRST = new Set(['goal', 'say']);
const PACKS = { po, goal, break: breaks, fix, say, glue: fix };

const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
let failed = false;
for (const name of wanted.length > 0 ? wanted : Object.keys(PACKS)) {
  const { models, compute } = PACKS[name];
  const source = parse(readFileSync(join(here, `${name}.src.yaml`), 'utf8'));
  const { version, usefulness, items } = source;
  const problems = [];
  const report = (item, error) => problems.push(`${name} ${item.id}: ${error.message}`);
  const texts = new Map();
  for (const item of items) {
    try {
      check(usefulness[item.tag] !== undefined, `no usefulness for tag ${item.tag}`);
      const wantedModels = models(item);
      for (const text of wantedModels) await dump(text);
      texts.set(item, wantedModels);
    } catch (error) {
      report(item, error);
    }
  }
  const proved = await prove([...texts.values()].flat());
  let at = 0;
  const built = [];
  for (const [item, own] of texts) {
    const results = proved.slice(at, (at += own.length));
    try {
      built.push({ item, ...(await compute(item, results, source)) });
    } catch (error) {
      report(item, error);
    }
  }
  if (args.includes('--list')) for (const r of built) console.log(`  ${r.item.id} [${r.item.model ?? r.item.world}] ${r.note}`);
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    failed = true;
    continue;
  }
  const result = built.map((r) => ({
    id: `eventb.${name}.${r.item.id}`,
    usefulness: usefulness[r.item.tag],
    tags: [r.item.tag],
    input: r.input,
    // The app shows `explain` from the start; where the hint would give the answer away, the view shows it at the end.
    ...(HINT_FIRST.has(name) ? { explain: r.item.hint.replace(/\.$/, ''), setup: r.setup } : { setup: { ...r.setup, why: r.item.hint.replace(/\.?$/, '.') } }),
  }));
  const header = `# Generated by scripts/eventb/build.mjs from ${name}.src.yaml and models/; obligations computed by Rodin. Do not edit by hand.\n`;
  writeFileSync(join(out, `${name}.yaml`), header + stringify({ version, items: result }, { lineWidth: 0 }));
  console.log(`${name}: ${result.length} items`);
}
if (failed) process.exit(1);

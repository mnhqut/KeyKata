// Event-B models as text and as something that runs: edits, small worlds, executing events.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Evaluator, key, makeSet, showValue, Undefined, valuesOf } from '../../src/modules/eventb/eval.ts';
import { findStates } from '../../src/modules/eventb/states.ts';
import { freeNames, parseFormula, toAscii, tokenise } from '../../src/modules/eventb/term.ts';
import { toType, typeCheck } from '../../src/modules/eventb/types.ts';

export const check = (ok, why) => {
  if (!ok) throw new Error(why);
};

/** Reads models/NAME.eventb. Its first line may be `// world: ints -1..4, size 3, USERS 1`: numbers, elements per set, elements of one set. */
export function loadModel(name) {
  const text = readFileSync(join(import.meta.dirname, 'models', `${name}.eventb`), 'utf8');
  const world = /^\/\/ world:(.*)$/m.exec(text)?.[1] ?? '';
  const [, low, high] = /ints (-?\d+)\.\.(\d+)/.exec(world) ?? [0, -1, 4];
  const size = Number(/size (\d+)/.exec(world)?.[1] ?? 3);
  return {
    text: text.replace(/^\s*\/\/.*\n/gm, '').trim(),
    ints: [Number(low), Number(high)],
    size,
    sizes: Object.fromEntries([...world.matchAll(/\b([A-Z]\w*) (\d+)/g)].map(([, set, n]) => [set, Number(n)])),
  };
}

/** Applies `change(formula)` to the line labelled `@label` at `COMPONENT/label` or `COMPONENT/event/label`. null deletes the line. */
export function editLine(text, at, change) {
  const path = at.split('/');
  let component = null;
  let event = null;
  let done = 0;
  const lines = text.split('\n').flatMap((line) => {
    const header = /^\s*(context|machine|event)\s+(\S+)/i.exec(line);
    if (header && header[1].toLowerCase() === 'event') event = header[2];
    else if (header) [component, event] = [header[2], null];
    const [, start, label, formula] = /^(\s*(?:theorem\s+)?@(\S+)\s+)(.*)$/.exec(line) ?? [];
    if (!label || [component, ...(event ? [event] : []), label].join('/') !== path.join('/')) return [line];
    done++;
    const next = change(formula);
    return next === null ? [] : [start + next];
  });
  check(done === 1, `${done} lines at ${at}`);
  return lines.join('\n');
}

/** Drops a clause keyword that an edit left without lines: `where` before `then`, for example. */
const dropEmptyClauses = (text) => text.replace(/^[ \t]*(?:where|then)[ \t]*\n(?=[ \t]*(?:then|end)\b)/gim, '');

export const applyEdits = (text, edits = []) =>
  dropEmptyClauses(edits.reduce((t, { at, to }) => editLine(t, at, () => to), text));

/** The components of a model, in order: [name, text]. */
export const components = (text) =>
  text.split(/^(?=(?:context|machine)\s)/im).filter((c) => c.trim()).map((c) => [/^\S+\s+(\S+)/.exec(c)[1], c.trimEnd()]);

const isEmptyContext = (text) => /^context\s+\S+\s+end$/i.test(text);

/** Components as shown to the learner. Contexts that declare nothing are left out. */
export const joinComponents = (parts) => parts.map(([, text]) => text).filter((text) => !isEmptyContext(text)).join('\n\n');

/** The components with only the event that one obligation of `machine` is about, and the abstract event it refines. */
export function onlyEvent(parts, machine, event) {
  const shown = [];
  let wanted = event;
  for (const [name, text] of parts.slice(0, parts.findIndex(([n]) => n === machine) + 1).reverse()) {
    if (/^context/i.test(text)) {
      shown.unshift([name, text]);
      continue;
    }
    if (wanted === null) continue;
    const [head, ...events] = text.split(/^(?=  event\s)/m);
    const body = events.find((e) => /^\s*event\s+(\S+)/.exec(e)[1] === wanted);
    check(body, `${name} has no event ${wanted}`);
    shown.unshift([name, `${head}${body.trimEnd().replace(/\nend$/, '').trimEnd()}\nend`]);
    wanted = wanted === 'INITIALISATION' ? wanted : (/^\s*event\s+\S+\s+refines\s+(\S+)/.exec(body)?.[1] ?? null);
  }
  return shown;
}

/** Elements for each carrier set: the constants that partition it, or b1, b2, b3 for BOOKS. */
export function worldOf(dump, { ints, size, sizes = {} }) {
  const sets = dump.contexts.flatMap((c) => c.carrier_sets.map((s) => s.name));
  const axioms = dump.contexts.flatMap((c) => c.axioms).map((a) => parseFormula(a.text));
  const carriers = {};
  for (const set of sets) {
    const listed = axioms.find((t) => t.op === 'KPARTITION' && t.args[0].name === set && t.args.slice(1).every((p) => p.op === 'SETEXT' && p.args.length === 1));
    const letter = sets.filter((s) => s[0] === set[0]).length > 1 ? set.toLowerCase().slice(0, 2) : set[0].toLowerCase();
    carriers[set] = listed ? listed.args.slice(1).map((p) => p.args[0].name) : Array.from({ length: sizes[set] ?? size }, (_, i) => `${letter}${i + 1}`);
  }
  return { carriers, ints };
}

/** The names a proof obligation is about, and all its hypotheses, ready for findStates. */
export function sequentScope(po, world) {
  const used = new Set([po.goal, ...po.given].flatMap((f) => [...freeNames(parseFormula(f))]));
  const names = Object.fromEntries(Object.entries(po.names).filter(([n]) => used.has(n) && !(n in world.carriers)));
  return { ...world, names, given: po.given };
}

const typesIn = (world, names) =>
  new Map(
    [...Object.keys(world.carriers).map((c) => [c, `ℙ(${c})`]), ...Object.entries(names)].map(([n, t]) => [n, toType(parseFormula(t))]),
  );

export function formula(source, world, names) {
  const term = parseFormula(source);
  if (term instanceof SyntaxError) throw new Error(`${source}: ${term.message}`);
  const evaluator = new Evaluator(typeCheck(term, typesIn(world, names)), world);
  const guard = (read) => (env) => {
    try {
      return read(env);
    } catch (e) {
      if (e instanceof Undefined) return null;
      throw e;
    }
  };
  return { holds: guard((env) => evaluator.holds(term, env)), outcomes: guard((env) => evaluator.outcomes(term, env)) };
}

export const envOf = (world, names, values) =>
  new Map([
    ...Object.entries(world.carriers).map(([c, items]) => [c, makeSet(items)]),
    ...Object.keys(names).map((n, i) => [n, values[i]]),
  ]);

/** A state in which the hypotheses hold and the goal does not, as text, or null. */
export function counterexample(po, world) {
  const scope = sequentScope(po, world);
  const goal = formula(po.goal, world, scope.names);
  const state = findStates(world, scope.names, scope.given).find((s) => goal.holds(envOf(world, scope.names, s)) !== true);
  return state ? showNames(scope.names, state) : null;
}

export const showNames = (names, values) =>
  Object.keys(names)
    .flatMap((n, i) => (values[i] === n ? [] : [`${n} = ${showValue(values[i])}`]))
    .join(', ');

/** One machine that can run: its state is one value per name in `names`. With a refinement, abstract and concrete events run together. */
export function runnable(dump, machineName, world) {
  const machine = dump.machines.find((m) => m.name === machineName);
  const abstract = dump.machines.find((m) => m.name === machine.refines);
  const contexts = dump.contexts.filter((c) => machine.internal_contexts.includes(c.name) || dump.contexts.some((d) => machine.internal_contexts.includes(d.name) && d.ancestors.includes(c.name)));
  const constants = Object.fromEntries(contexts.flatMap((c) => c.constants).map((c) => [c.name, c.type]));
  const variables = Object.fromEntries(machine.variables.map((v) => [v.name, v.type]));
  const names = { ...constants, ...variables };
  const axioms = contexts.flatMap((c) => c.axioms).map((a) => a.text);

  const read = (event) => {
    const refined = abstract?.events.filter((e) => event.refines.includes(e.label)) ?? [];
    check(refined.length <= 1, `${event.label} refines several events`);
    const types = Object.fromEntries([...refined.flatMap((e) => e.parameters), ...event.parameters].map((p) => [p.name, p.type]));
    const inner = { ...names, ...types };
    return {
      label: event.label,
      parameters: event.parameters.map((p) => p.name),
      hidden: Object.keys(types).filter((p) => !event.parameters.some((q) => q.name === p)),
      types,
      guards: event.guards.map((g) => formula(g.text, world, inner)),
      actions: [...refined.flatMap((e) => e.actions), ...event.actions].map((a) => formula(a.text, world, inner)),
    };
  };
  const events = machine.events.map(read);
  const typeValues = (type) => valuesOf(toType(parseFormula(type)), world);

  /** States an event leads to from an environment, as [label, values]. */
  function fire(event, env) {
    check(event.hidden.length === 0, `${event.label}: abstract parameters that the refinement drops are not supported`);
    let bindings = [env];
    for (const p of event.parameters) bindings = bindings.flatMap((b) => typeValues(event.types[p]).map((v) => new Map(b).set(p, v)));
    return bindings.flatMap((b) => {
      if (!event.guards.every((g) => g.holds(b) === true)) return [];
      let results = [new Map(b)];
      for (const action of event.actions)
        for (const [name, values] of Object.entries(action.outcomes(b) ?? {}))
          results = results.flatMap((r) => values.map((v) => new Map(r).set(name, v)));
      const label = event.parameters.length ? `${event.label}(${event.parameters.map((p) => showValue(b.get(p))).join(',')})` : event.label;
      return results.map((r) => [label, Object.keys(names).map((n) => r.get(n))]);
    });
  }

  return {
    names,
    constants,
    variables,
    axioms,
    invariants: machine.invariants.map((i) => ({ label: i.label, text: i.text, theorem: i.theorem, inherited: i.inherited_from ?? null })),
    initial(constantValues) {
      const env = envOf(world, constants, constantValues);
      return fire(events.find((e) => e.label === 'INITIALISATION'), env).map(([, state]) => state);
    },
    steps: (state) => events.filter((e) => e.label !== 'INITIALISATION').flatMap((e) => fire(e, envOf(world, names, state))),
  };
}

const TIGHT_BEFORE = new Set([')', ']', '}', ',', '∼', '·', '‥']);
const TIGHT_AFTER = new Set(['(', '[', '{', '∀', '∃', '·', '‥', 'λ']);

/** Drops the types Rodin writes after ⦂, and the brackets that only they needed: (∅ ⦂ ℙ(S)) becomes ∅. */
function withoutTypes(tokens) {
  const out = [];
  let i = 0;
  const skipGroup = () => {
    let depth = 0;
    do depth += tokens[i] === '(' ? 1 : tokens[i] === ')' ? -1 : 0;
    while (++i && depth > 0);
  };
  while (i < tokens.length) {
    if (tokens[i] !== '⦂') {
      out.push(tokens[i++]);
      continue;
    }
    do {
      i++;
      if (tokens[i] === 'ℙ') i++;
      if (tokens[i] === '(') skipGroup();
      else i++;
    } while (tokens[i] === '×');
    if (tokens[i] === ')' && out.at(-2) === '(' && out.at(-1) === '∅' && !/^[\p{L}\d_)\]∼]/u.test(out.at(-3) ?? '')) {
      out.splice(-2, 1);
      i++;
    }
  }
  return out;
}

/** A formula as a person would type it: ASCII, with spaces around operators. */
export function typedForm(source) {
  const tokens = withoutTypes(tokenise(source));
  let out = '';
  tokens.forEach((token, i) => {
    const previous = tokens[i - 1];
    const isWord = (t) => t !== undefined && /^[\p{L}\d_]/u.test(t) && !['∨', '¬', 'mod', 'λ'].includes(t);
    const call = (token === '(' || token === '[') && previous !== undefined && (isWord(previous) || [')', ']', '∼'].includes(previous) || /^ℙ/.test(previous));
    const unary = previous === '−' && (i === 1 || !(isWord(tokens[i - 2]) || [')', ']', '}', '∼'].includes(tokens[i - 2])));
    if (out && !TIGHT_BEFORE.has(token) && !TIGHT_AFTER.has(previous) && !call && !unary) out += ' ';
    out += toAscii(token);
  });
  const same = tokenise(out);
  check(same.length === tokens.length && same.every((t, i) => t === tokens[i]), `typedForm changed ${source} to ${out}`);
  return out;
}

export { findStates, key, parseFormula };

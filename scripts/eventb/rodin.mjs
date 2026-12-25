// Runs the Event-B tools and reads their output. Needs `rossi` and `rodin-headless` on the PATH.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const PROFILE = 'Default Auto Tactic with SMT'; // Rodin's default profile runs no SMT solver
const ATTEMPTS = 5;
const MODELS_PER_RUN = 40;
const CACHE = join(import.meta.dirname, '../../node_modules/.cache/keykata-eventb');

async function inFolder(job) {
  const folder = await mkdtemp(join(tmpdir(), 'keykata-eventb-'));
  try {
    return await job(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const cacheFile = (kind, input) => join(CACHE, `${kind}-${createHash('sha256').update(input).digest('hex').slice(0, 24)}.json`);

function recall(kind, input) {
  const file = cacheFile(kind, input);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

function remember(kind, input, result) {
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(cacheFile(kind, input), JSON.stringify(result));
  return result;
}

export const cached = async (kind, input, compute) => recall(kind, input) ?? remember(kind, input, await compute());

const output = (error) => `${error.stdout ?? ''}${error.stderr ?? ''}`.trim() || error.message;

/** The checked model as Rossi's JSON. Any syntax or type error is an error. */
export const dump = (text) =>
  cached('dump', text, () =>
    inFolder(async (folder) => {
      const file = join(folder, 'model.eventb');
      writeFileSync(file, text);
      try {
        await run('rossi', ['validate', file]);
        const { stdout } = await run('rossi', ['dump', file], { maxBuffer: 1 << 28 });
        return JSON.parse(stdout);
      } catch (error) {
        const lines = (error.stdout?.startsWith('{') ? error.stderr : output(error)).split('\n').filter((l) => !/^(✓|=|\s*(Total|Passed|Failed|Summary))/.test(l));
        throw new Error(lines.join('\n').trim() || 'Rossi rejects the model without a reason: is a parameter left without a type?');
      }
    }),
  );

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (_, d, x, n) => (n ? ENTITIES[n] : String.fromCodePoint(d ? Number(d) : parseInt(x, 16))));

/** Elements of Rodin's files as { tag, name, source, predicate…, children }, prefixes dropped. */
function readXml(text) {
  const root = { children: [] };
  const stack = [root];
  for (const [, close, tag, attributes, self] of text.matchAll(/<(\/?)([\w.]+)((?:\s+[\w.]+="[^"]*")*)\s*(\/?)>/g)) {
    if (close) {
      stack.pop();
      continue;
    }
    const element = { tag: tag.split('.').at(-1), children: [] };
    for (const [, name, value] of attributes.matchAll(/([\w.]+)="([^"]*)"/g)) element[name.split('.').at(-1)] = unescape(value);
    stack.at(-1).children.push(element);
    if (!self) stack.push(element);
  }
  return root.children[0].children;
}

const of = (element, tag) => element.children.filter((c) => c.tag === tag);

function readObligations(poText, statusText) {
  const file = readXml(poText);
  const sets = new Map(file.filter((e) => e.tag === 'poPredicateSet').map((e) => [e.name, e]));
  const status = new Map(readXml(statusText).map((e) => [e.name, Number(e.confidence) > 500]));
  const chain = (set) => {
    const parent = set.parentSet && sets.get(set.parentSet.split('#').at(-1).replaceAll('\\', ''));
    if (set.parentSet && !parent) throw new Error(`no predicate set ${set.parentSet}`);
    return [...(parent ? chain(parent) : []), set];
  };
  return file
    .filter((e) => e.tag === 'poSequent')
    .map((sequent) => {
      const hypotheses = chain(of(sequent, 'poPredicateSet')[0]);
      return {
        name: sequent.name,
        proved: status.get(sequent.name) ?? false,
        goal: of(sequent, 'poPredicate')[0].predicate,
        given: hypotheses.flatMap((s) => of(s, 'poPredicate').map((p) => p.predicate)),
        names: Object.fromEntries(hypotheses.flatMap((s) => of(s, 'poIdentifier').map((p) => [p.name, p.type]))),
      };
    });
}

export const componentNames = (text) => [...text.matchAll(/^\s*(?:context|machine)\s+(\S+)/gim)].map((m) => m[1]);

/** Component names made unique, so that many models fit in one Rodin project. */
function prefixed(text, prefix) {
  return componentNames(text).reduce((t, name) => t.replace(new RegExp(String.raw`\b${name}\b`, 'g'), prefix + name), text);
}

async function proveTogether(models) {
  return inFolder(async (folder) => {
    const files = models.map((text, i) => {
      const file = join(folder, `m${i}.eventb`);
      writeFileSync(file, prefixed(text, `m${i}_`));
      return file;
    });
    const zip = join(folder, 'project.zip');
    let log = '';
    for (let attempt = 1; ; attempt++) {
      await run('rossi', ['export', ...files, '--output', zip]);
      try {
        log = output(await run('rodin-headless', ['autoprove', '--strict', '--tactic-profile', PROFILE, zip], { cwd: folder, maxBuffer: 1 << 28 }));
      } catch (error) {
        log = output(error);
      }
      if (/^Static check: ALL COMPONENTS ACCURATE/m.test(log)) break;
      // Rodin's static check fails at random on correct models, so a failure counts only if it repeats.
      if (attempt === ATTEMPTS) throw new Error(`Rodin never built the models:\n${log.slice(-3000)}`);
    }
    await run('unzip', ['-qo', zip, '-d', join(folder, 'out')]);
    const paths = readdirSync(join(folder, 'out'), { recursive: true });
    const read = (name) => readFileSync(join(folder, 'out', paths.find((p) => p === name || p.endsWith(`/${name}`))), 'utf8');
    return models.map((text, i) =>
      Object.fromEntries(
        componentNames(text).map((c) => [c, readObligations(read(`m${i}_${c}.bpo`), read(`m${i}_${c}.bps`))]),
      ),
    );
  });
}

/** For each model: component name → its proof obligations, as Rodin generates them, and whether its automatic provers succeed. */
export async function prove(models) {
  const results = new Map();
  const todo = [];
  for (const text of new Set(models)) {
    const known = recall('prove', text);
    if (known) results.set(text, known);
    else todo.push(text);
  }
  for (let i = 0; i < todo.length; i += MODELS_PER_RUN) {
    const batch = todo.slice(i, i + MODELS_PER_RUN);
    console.error(`Rodin: models ${i + 1} to ${i + batch.length} of ${todo.length}`);
    const proved = await proveTogether(batch);
    batch.forEach((text, j) => results.set(text, remember('prove', text, proved[j])));
  }
  return models.map((text) => results.get(text));
}

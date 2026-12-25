// Runs Maude and reads its output. Needs Maude 3.5 as `maude` on the PATH, or its path in the MAUDE variable.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const MAUDE = process.env.MAUDE ?? 'maude';
const TIMEOUT_MS = 20_000;

/** Runs one script in a fresh Maude. Any warning is an error: Maude goes on after a bad module or a failed parse. */
export async function runMaude(source) {
  const folder = await mkdtemp(join(tmpdir(), 'keykata-maude-'));
  try {
    const file = join(folder, 'run.maude');
    await writeFile(file, `set show timing off .\n${source}\n`);
    return await new Promise((resolve, reject) => {
      const child = spawn(MAUDE, ['-no-banner', '-no-wrap', '-no-advise', '-no-ansi-color', '-batch', file], {
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: TIMEOUT_MS,
      });
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (err += d));
      child.on('error', reject);
      child.on('close', (code, signal) => {
        if (signal) reject(new Error('Maude ran too long: does the item terminate?'));
        else if (code !== 0 || err.trim()) reject(new Error(err.trim() || `Maude exited with ${code}`));
        else resolve(out);
      });
    });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Runs `job` on every item, a few at a time, keeping the order. */
export async function mapParallel(items, job, width = 8) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await job(items[i]);
    }
  };
  await Promise.all(Array.from({ length: width }, worker));
  return results;
}

/** `match` output: one object per matcher. */
export function readMatchers(out) {
  if (/^No match\.$/m.test(out)) return [];
  return out
    .split(/^Matcher \d+$/m)
    .slice(1)
    .map((block) => Object.fromEntries([...block.matchAll(/^(\S+) --> (.*)$/gm)].map(([, name, value]) => [name, value])));
}

/** `show search graph` output. */
export function readGraph(out) {
  const states = [];
  const arcs = [];
  for (const line of out.split('\n')) {
    const state = /^state (\d+), [^:]+: (.*)$/.exec(line);
    const arc = /^arc \d+ ===> state (\d+) (.*)$/.exec(line);
    if (state) {
      states[Number(state[1])] = state[2];
      arcs[Number(state[1])] = [];
    } else if (arc) {
      const labels = [...arc[2].matchAll(/\(c?rl (?:\[([^\]]+)\] )?:?/g)].map((m) => m[1]);
      for (const label of new Set(labels)) arcs.at(-1).push({ label, to: Number(arc[1]) });
    }
  }
  return { states, arcs };
}

/** `red` output with `set trace whole on`: the equations used on the term itself, in Maude's order. */
export function readTrace(out) {
  return [...out.matchAll(/^\*+ equation\n(.*)\nOld: (.*)\n[\s\S]*?^New: (.*)$/gm)].map(([, equation, before, after]) => ({
    label: /^c?eq \[([^\]]+)\]/.exec(equation)?.[1] ?? null,
    before,
    after,
  }));
}

export const readResult = (out) => /^result [^:]+: (.*)$/m.exec(out)?.[1];

export const readSort = (out) => /^result ([^:]+): /m.exec(out)?.[1];

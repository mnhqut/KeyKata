import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const TOOLCHAIN = 'leanprover/lean4:v4.37.1';

/** Folder of a Lake project that has Mathlib, from the environment or the uncommitted .env.local. */
function mathlibProject() {
  const file = join(import.meta.dirname, '../../.env.local');
  if (existsSync(file)) process.loadEnvFile(file);
  const folder = process.env.KEYKATA_MATHLIB;
  if (!folder) throw new Error('Set KEYKATA_MATHLIB to a Lake project that has Mathlib (see README)');
  return folder;
}

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }, (error, stdout, stderr) => {
      // Lean exits with 1 when any line has an error; callers read the messages.
      if (error && error.code !== 1) reject(new Error(`${command} failed: ${stderr || error.message}`));
      else resolve(stdout);
    });
  });
}

/** Runs one-line Lean commands after a prelude; returns, for each line, its error (or null) and its logged JSON. */
export async function runLean(prelude, lines, { mathlib = false } = {}) {
  const head = prelude.trimEnd().split('\n');
  const dir = await mkdtemp(join(tmpdir(), 'keykata-lean-'));
  try {
    const file = join(dir, 'Pack.lean');
    await writeFile(file, [...head, ...lines].join('\n') + '\n');
    // Lean stops reporting after 100 errors by default, and failed attempts are expected here.
    const args = ['--json', '-DmaxErrors=100000', file];
    const output = mathlib
      ? await run('lake', ['env', 'lean', ...args], mathlibProject())
      : await run('lean', [`+${TOOLCHAIN}`, ...args]);
    const results = lines.map(() => ({ error: null, data: null }));
    for (const message of output.split('\n').filter(Boolean).map((l) => JSON.parse(l))) {
      const result = results[message.pos.line - head.length - 1];
      if (!result) {
        if (message.severity === 'error') throw new Error(`Prelude: ${message.data}`);
      } else if (message.severity === 'error') result.error ??= message.data;
      else if (message.severity === 'information' && /^[[{]/.test(message.data)) result.data = JSON.parse(message.data);
    }
    return results;
  } finally {
    await rm(dir, { recursive: true });
  }
}

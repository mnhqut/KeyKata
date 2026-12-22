import Dexie, { type Table } from 'dexie';
import type { Attempt } from './types';

class KeyKataDB extends Dexie {
  attempts!: Table<Attempt, number>;

  constructor() {
    super('keykata');
    this.version(1).stores({ attempts: '++id, itemId, sessionId, tDone' });
    this.version(2).stores({ attempts: '++id, itemId, module, sessionId, tDone' });
  }
}

export const db = new KeyKataDB();

export function saveAttempt(attempt: Attempt): Promise<number> {
  return db.attempts.add(attempt);
}

export function moduleAttempts(module: string): Promise<Attempt[]> {
  return db.attempts.where('module').equals(module).toArray();
}

export async function exportAttempts(): Promise<Blob> {
  return new Blob([JSON.stringify(await db.attempts.toArray())], { type: 'application/json' });
}

/** Re-adds exported rows under new ids, skipping rows already present (same session + item + finish time). */
export async function importAttempts(json: string): Promise<number> {
  const rows = (JSON.parse(json) as Attempt[]).map(({ id: _id, ...row }) => row);
  const existing = new Set((await db.attempts.toArray()).map((a) => `${a.sessionId}|${a.itemId}|${a.tDone}`));
  const fresh = rows.filter((a) => !existing.has(`${a.sessionId}|${a.itemId}|${a.tDone}`));
  await db.attempts.bulkAdd(fresh);
  return fresh.length;
}

/** Asks the browser not to evict IndexedDB under storage pressure. */
export function requestPersistentStorage(): void {
  void navigator.storage?.persist?.();
}

const WORKSPACE_SESSION = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'workspace';

/** Records a completed round from an interactive workspace module into the unified IndexedDB log. */
export async function recordWorkspaceAttempt(params: {
  module: string;
  itemId: string;
  correct: boolean;
  errors?: number;
  durationMs?: number;
}): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const now = Date.now();
  const dur = Math.max(0, Math.round(params.durationMs ?? 0));
  const errors = params.errors ?? (params.correct ? 0 : 1);
  const attempt: Attempt = {
    itemId: params.itemId,
    module: params.module,
    sessionId: WORKSPACE_SESSION,
    seed: 0,
    packVersion: '1',
    mode: 'learning',
    answerVisible: false,
    preferred: params.correct,
    tShow: now - dur,
    tFirstKey: now - dur,
    tDone: now,
    errors,
    keystrokes: [],
  };
  try {
    await saveAttempt(attempt);
  } catch {
    // ignore storage quota / private mode
  }
}

export interface ModuleProgressSummary {
  attempts: number;
  clean: number;
}

/** Aggregates lifetime attempt counts and clean-solve counts per skill ID from IndexedDB. */
export async function allModuleSummaries(): Promise<Map<string, ModuleProgressSummary>> {
  const map = new Map<string, ModuleProgressSummary>();
  if (typeof indexedDB === 'undefined') return map;
  try {
    const all = await db.attempts.toArray();
    for (const a of all) {
      const mod = a.module ?? 'editor-text';
      const entry = map.get(mod) ?? { attempts: 0, clean: 0 };
      entry.attempts += 1;
      if (a.errors === 0) entry.clean += 1;
      map.set(mod, entry);
    }
  } catch {
    // ignore
  }
  return map;
}

import Dexie, { type Table } from 'dexie';
import type { Attempt } from './types';

class KeyKataDB extends Dexie {
  attempts!: Table<Attempt, number>;

  constructor() {
    super('keykata');
    this.version(1).stores({ attempts: '++id, itemId, sessionId, tDone' });
    this.version(2).stores({ attempts: '++id, itemId, module, sessionId, tDone' });
    // A row without a module would be missing from the module indexes; such rows count as editor-text.
    this.version(3)
      .stores({ attempts: '++id, itemId, module, sessionId, tDone, [module+errors]' })
      .upgrade((tx) =>
        tx
          .table<Attempt>('attempts')
          .filter((a) => a.module === undefined)
          .modify({ module: 'editor-text' }),
      );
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
  const rows = (JSON.parse(json) as Attempt[]).map(({ id: _id, ...row }) => ({
    ...row,
    module: row.module ?? 'editor-text',
  }));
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

/** Lifetime attempt and clean-solve counts of the given skills. Counts index entries only, so it stays fast on a long log. */
export async function moduleSummaries(modules: readonly string[]): Promise<Map<string, ModuleProgressSummary>> {
  if (typeof indexedDB === 'undefined') return new Map();
  try {
    const entries = await db.transaction('r', db.attempts, () =>
      Promise.all(
        modules.map(async (module): Promise<[string, ModuleProgressSummary]> => {
          const [attempts, clean] = await Promise.all([
            db.attempts.where({ module }).count(),
            db.attempts.where({ module, errors: 0 }).count(),
          ]);
          return [module, { attempts, clean }];
        }),
      ),
    );
    return new Map(entries);
  } catch {
    return new Map(); // the hub works without progress numbers
  }
}

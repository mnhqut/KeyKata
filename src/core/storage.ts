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

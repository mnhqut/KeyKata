import type { GraphSize, MstAlgorithm } from './engine';

export type GraphMode = 'demo' | 'practice';

export interface GraphSettings {
  mode: GraphMode;
  mstAlgo: MstAlgorithm;
  size: GraphSize;
}

const KEY = 'keykata.graphs';

const DEFAULT_SETTINGS: GraphSettings = {
  mode: 'demo',
  mstAlgo: 'prim',
  size: 6,
};

export function loadGraphSettings(): GraphSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GraphSettings>;
    const mode: GraphMode = parsed.mode === 'practice' ? 'practice' : 'demo';
    const mstAlgo: MstAlgorithm = parsed.mstAlgo === 'kruskal' ? 'kruskal' : 'prim';
    const size: GraphSize =
      parsed.size === 5 || parsed.size === 6 || parsed.size === 7 || parsed.size === 8
        ? parsed.size
        : DEFAULT_SETTINGS.size;
    return { mode, mstAlgo, size };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveGraphSettings(next: GraphSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy errors.
  }
}

import type { TreeSize } from './engine';

export type TreeMode = 'demo' | 'practice';

export interface TreeSettings {
  mode: TreeMode;
  size: TreeSize;
}

const KEY = 'keykata.trees';

const DEFAULT_SETTINGS: TreeSettings = {
  mode: 'demo',
  size: 6,
};

export function loadTreeSettings(): TreeSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TreeSettings>;
    const mode: TreeMode = parsed.mode === 'practice' ? 'practice' : 'demo';
    const size: TreeSize =
      parsed.size === 5 || parsed.size === 6 || parsed.size === 7 || parsed.size === 8 || parsed.size === 9
        ? parsed.size
        : DEFAULT_SETTINGS.size;
    return { mode, size };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveTreeSettings(next: TreeSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy errors.
  }
}

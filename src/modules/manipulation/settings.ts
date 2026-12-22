const KEY = 'keykata.manipulation.v1';

export type ManipulationPlayMode = 'demo' | 'practice';

export interface ManipulationSettings {
  playMode: ManipulationPlayMode;
  families: string[];
  contexts: string[];
}

const DEFAULTS: ManipulationSettings = {
  playMode: 'practice',
  families: [],
  contexts: [],
};

export function loadManipulationSettings(): ManipulationSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<ManipulationSettings>;
    return {
      playMode: parsed.playMode === 'demo' ? 'demo' : 'practice',
      families: Array.isArray(parsed.families) ? parsed.families.filter((f): f is string => typeof f === 'string') : [],
      contexts: Array.isArray(parsed.contexts) ? parsed.contexts.filter((c): c is string => typeof c === 'string') : [],
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveManipulationSettings(s: ManipulationSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota / private mode
  }
}

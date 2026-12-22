const KEY = 'keykata.fallacy.v1';

export type FallacyPlayMode = 'demo' | 'practice';

export interface FallacySettings {
  playMode: FallacyPlayMode;
  categories: string[];
  domains: string[];
}

const DEFAULTS: FallacySettings = {
  playMode: 'practice',
  categories: [],
  domains: [],
};

export function loadFallacySettings(): FallacySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<FallacySettings>;
    return {
      playMode: parsed.playMode === 'demo' ? 'demo' : 'practice',
      categories: Array.isArray(parsed.categories)
        ? parsed.categories.filter((c): c is string => typeof c === 'string')
        : [],
      domains: Array.isArray(parsed.domains) ? parsed.domains.filter((d): d is string => typeof d === 'string') : [],
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveFallacySettings(s: FallacySettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota / private mode
  }
}

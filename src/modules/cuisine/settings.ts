const KEY = 'keykata.cuisine.v1';

export interface CuisineSettings {
  tags: string[];
  matchAll: boolean;
}

const DEFAULTS: CuisineSettings = {
  tags: [],
  matchAll: false,
};

export function loadCuisineSettings(): CuisineSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<CuisineSettings>;
    return {
      tags: Array.isArray(parsed.tags) ? parsed.tags.filter((t): t is string => typeof t === 'string') : [],
      matchAll: typeof parsed.matchAll === 'boolean' ? parsed.matchAll : false,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveCuisineSettings(s: CuisineSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota / private mode
  }
}

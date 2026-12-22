const KEY = 'keykata.rhetoric.v1';

export type RhetoricPlayMode = 'demo' | 'practice';

export interface RhetoricSettings {
  playMode: RhetoricPlayMode;
  families: string[];
  genres: string[];
}

const DEFAULTS: RhetoricSettings = {
  playMode: 'practice',
  families: [],
  genres: [],
};

export function loadRhetoricSettings(): RhetoricSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<RhetoricSettings>;
    return {
      playMode: parsed.playMode === 'demo' ? 'demo' : 'practice',
      families: Array.isArray(parsed.families) ? parsed.families.filter((f): f is string => typeof f === 'string') : [],
      genres: Array.isArray(parsed.genres) ? parsed.genres.filter((g): g is string => typeof g === 'string') : [],
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveRhetoricSettings(s: RhetoricSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota / private mode
  }
}

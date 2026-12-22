export type CubeMode = 'demo' | 'practice';

export interface CubeSettings {
  mode: CubeMode;
  show2d: boolean;
}

const KEY = 'keykata.cube';

const DEFAULT_SETTINGS: CubeSettings = {
  mode: 'demo',
  show2d: true,
};

export function loadCubeSettings(): CubeSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CubeSettings>;
    return {
      mode: parsed.mode === 'practice' ? 'practice' : 'demo',
      show2d: typeof parsed.show2d === 'boolean' ? parsed.show2d : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveCubeSettings(next: CubeSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
}

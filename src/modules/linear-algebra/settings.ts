import type { Goal, MatrixSize } from './math';
import type { SimplexSize } from './simplex';

export type LinAlgTopic = 'gaussian' | 'simplex';
export type LinAlgMode = 'demo' | 'practice';

export interface LinAlgSettings {
  topic: LinAlgTopic;
  mode: LinAlgMode;
  size: MatrixSize;
  goal: Goal;
  simplexSize: SimplexSize;
}

const KEY = 'keykata.linalg';

const DEFAULT_SETTINGS: LinAlgSettings = {
  topic: 'gaussian',
  mode: 'demo',
  size: [3, 4],
  goal: 'RREF',
  simplexSize: [2, 2],
};

export function loadLinAlgSettings(): LinAlgSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<LinAlgSettings>;
    const topic: LinAlgTopic = parsed.topic === 'simplex' ? 'simplex' : 'gaussian';
    const mode: LinAlgMode = parsed.mode === 'practice' ? 'practice' : 'demo';
    const size =
      Array.isArray(parsed.size) && parsed.size.length === 2
        ? ([Number(parsed.size[0]), Number(parsed.size[1])] as MatrixSize)
        : DEFAULT_SETTINGS.size;
    const goal: Goal = parsed.goal === 'REF' ? 'REF' : 'RREF';
    const simplexSize =
      Array.isArray(parsed.simplexSize) && parsed.simplexSize.length === 2
        ? ([Number(parsed.simplexSize[0]), Number(parsed.simplexSize[1])] as SimplexSize)
        : DEFAULT_SETTINGS.simplexSize;
    return { topic, mode, size, goal, simplexSize };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveLinAlgSettings(next: LinAlgSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

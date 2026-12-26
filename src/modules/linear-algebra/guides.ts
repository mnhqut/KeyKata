import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const linearAlgebraGuides: Record<string, SkillGuideData> = {
  'linear-algebra': {
    summary:
      'Gaussian elimination solves linear systems and finds matrix rank by reducing any matrix to Row Echelon Form (REF) or Reduced Row Echelon Form (RREF) using three elementary row operations.',
    steps: [
      'Pick the leftmost non-zero column and swap a non-zero pivot into the current row.',
      'Use Row Replace (Rᵢ ← Rᵢ + k·Rⱼ) to turn entries below the pivot into 0.',
      'Move down-right to the next pivot and repeat until all entries below pivots are 0 (REF).',
      'For RREF: scale each pivot row so the pivot is 1, then eliminate entries above each pivot.',
    ],
    howToUse:
      'Choose matrix size, goal (REF or RREF), and Demo or Practice, then click Generate. The computer handles exact fraction arithmetic so you focus purely on choosing row operations. In Practice mode, click Done when you think the matrix is reduced.',
    tips: [
      'Swap: R1 ↔ R2 · Scale: R1 ← (1/2)R1 · Replace: R2 ← R2 - 3R1',
      'Demo mode plays the next optimal step once; click Replay or adjust Demo speed in the top bar.',
    ],
  },
  'linear-algebra-simplex': {
    summary:
      'The Simplex method maximizes a linear objective subject to linear inequalities by walking along vertices of the feasible polytope until no variable can improve the objective.',
    steps: [
      'Read the bottom objective row: pick a column with a negative coefficient as the entering variable (most negative by standard rule).',
      'Compute the positive ratio RHS / entry for each constraint row; the smallest non-negative ratio picks the leaving pivot row.',
      'Pivot on that cell (scale row so pivot = 1, eliminate the rest of the column to 0).',
      'Repeat until the objective row has no negative entries — the solution is now optimal.',
    ],
    howToUse:
      'Pick tableau size and Demo or Practice, then click Generate. Click any valid pivot cell (or type the pivot) and the computer updates the tableau with exact fractions. Click Optimal when no negative entries remain in the objective row.',
    tips: [
      'Entering column = negative entry in bottom objective row.',
      'Leaving row = smallest non-negative (RHS ÷ column entry) with column entry > 0.',
    ],
  },
};

import { MAX_AVERAGE, MIN_AVERAGE, roundAverage } from './status';

export type AverageSource = 'grades' | 'manual' | 'none';

export interface ResolvedAverage {
  /** One decimal, or null when there is nothing to go on. */
  value: number | null;
  source: AverageSource;
}

/**
 * The student's own average ("Ditt snitt"):
 * - the mean of graded assessments when there are any (unless the student chose to type
 *   their own),
 * - otherwise the manually entered value,
 * - otherwise nothing.
 */
export function resolveAverage(input: {
  graded: number | null;
  manual: number | null;
  preferManual: boolean;
}): ResolvedAverage {
  const { graded, manual, preferManual } = input;
  if (manual !== null && (preferManual || graded === null)) {
    return { value: roundAverage(manual), source: 'manual' };
  }
  if (graded !== null) return { value: roundAverage(graded), source: 'grades' };
  return { value: null, source: 'none' };
}

/**
 * Parses a typed average: "4,2", "4.2", " 5 " → 4.2, 4.2, 5. Rounds to one decimal.
 * Anything outside 1–6 or not a number gives null.
 */
export function parseAverage(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = roundAverage(Number(cleaned));
  return value >= MIN_AVERAGE && value <= MAX_AVERAGE ? value : null;
}

/** Keeps a slider or stored value inside 1–6 with one decimal. */
export function clampAverage(value: number): number {
  return roundAverage(Math.min(MAX_AVERAGE, Math.max(MIN_AVERAGE, value)));
}

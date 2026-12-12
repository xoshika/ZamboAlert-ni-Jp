// Decides which live GPS fixes the rescuer map shows and the backend gets.
// Kept free of expo imports so it can be tested with node.
import { distanceM } from './navigation';

/** The parts of a fix the filter looks at. */
export interface FilterFix {
  lat: number;
  lng: number;
  /** Metres; null when the phone did not say (unknown, never counts as better). */
  accuracy: number | null;
  /** When the phone took the fix (ms since 1970). */
  timestamp: number;
}

/** A fix at least this precise (metres) counts as good. */
export const FIX_GOOD_ACCURACY_M = 100;
/** A good accepted fix younger than this blocks poor fixes; an older one no longer blocks jumps. */
export const FIX_RECENT_MS = 30_000;
/** Faster than this (m/s) from the last accepted fix is a jump, not movement. */
export const FIX_MAX_SPEED_MPS = 60;
/** Fixes closer in time than this are timed as this far apart for the speed check. */
const FIX_MIN_SPEED_INTERVAL_MS = 1000;

const isGood = (accuracy: number | null) => accuracy !== null && accuracy <= FIX_GOOD_ACCURACY_M;

/** True when `next` has a known accuracy finer than `last` (a known one beats an unknown one). */
function isMorePrecise(next: number | null, last: number | null): boolean {
  if (next === null) return false;
  return last === null || next < last;
}

/**
 * Whether a fresh fix replaces the last accepted one (`last`, null before the first).
 * - The first fresh fix is always accepted.
 * - A fix not newer than the last accepted one is rejected.
 * - A fix less precise than 100 m is rejected while a good (≤ 100 m) accepted
 *   fix is less than 30 s old.
 * - A fix implying more than 60 m/s from the last accepted one is rejected,
 *   unless it is more precise than that one or that one is over 30 s old (so
 *   the filter cannot stay stuck on a wrong fix).
 * Fix ages are measured between the two fixes' own timestamps.
 */
export function acceptFix(last: FilterFix | null, next: FilterFix): boolean {
  if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng) || !Number.isFinite(next.timestamp)) return false;
  if (!last) return true;
  if (next.timestamp <= last.timestamp) return false;

  const ageMs = next.timestamp - last.timestamp;
  const lastIsRecent = ageMs < FIX_RECENT_MS;

  if (next.accuracy !== null && !isGood(next.accuracy) && isGood(last.accuracy) && lastIsRecent) return false;

  const seconds = Math.max(ageMs, FIX_MIN_SPEED_INTERVAL_MS) / 1000;
  const speed = distanceM(last, next) / seconds;
  if (speed > FIX_MAX_SPEED_MPS && !isMorePrecise(next.accuracy, last.accuracy) && ageMs <= FIX_RECENT_MS) {
    return false;
  }
  return true;
}

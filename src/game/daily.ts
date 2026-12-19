import type { Fact } from "./types";
import { hashString, mulberry32, shuffle } from "./rng";

/** Day 1 of the daily challenge. */
const EPOCH = Date.UTC(2026, 11, 1);
const DAY_MS = 86_400_000;
export const DAILY_SIZE = 10;

/** Daily challenge number for the player's local calendar date (1-based). */
export function dailyNumber(now: Date = new Date()): number {
  const localMidnightUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((localMidnightUtc - EPOCH) / DAY_MS) + 1;
}

/**
 * Everyone gets the same 10 cards on the same day: a deterministic shuffle seeded
 * by the day number, with the mix balanced between facts and fictions.
 */
export function dailyDeck(facts: readonly Fact[], day: number): Fact[] {
  const rand = mulberry32(hashString(`polymath-daily-${day}`));
  const ordered = [...facts].sort((a, b) => a.id.localeCompare(b.id));
  const shuffled = shuffle(ordered, rand);
  const trues = shuffled.filter((f) => f.isFact);
  const falses = shuffled.filter((f) => !f.isFact);
  const nTrue = 4 + Math.floor(rand() * 3); // 4–6 facts, the rest fiction
  const picked = [...trues.slice(0, nTrue), ...falses.slice(0, DAILY_SIZE - nTrue)];
  return shuffle(picked, rand);
}

/** Milliseconds until the next local midnight. */
export function msUntilNextDaily(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/** "6h 12m", "42m", or "under a minute" for the time left until the next daily. */
export function formatCountdown(ms: number): string {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h === 0 && m === 0) return "under a minute";
  return h ? `${h}h ${m}m` : `${m}m`;
}

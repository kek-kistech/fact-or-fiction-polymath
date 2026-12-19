import type { Discipline, Fact, Progress } from "./types";
import { shuffle } from "./rng";

export const ROUND_SIZE = 10;

/**
 * Builds a round so players see new material first and missed cards come back
 * (light spaced repetition): missed > unseen > least-recently-seen.
 */
export function buildDeck(
  facts: readonly Fact[],
  progress: Pick<Progress, "cards">,
  opts: { discipline: Discipline | "All"; size?: number; rand?: () => number; now?: number },
): Fact[] {
  const rand = opts.rand ?? Math.random;
  const size = opts.size ?? ROUND_SIZE;
  const now = opts.now ?? Date.now();
  const pool = opts.discipline === "All" ? facts : facts.filter((f) => f.discipline === opts.discipline);

  const score = (f: Fact): number => {
    const mem = progress.cards[f.id];
    if (!mem) return 2 + rand(); // unseen
    // Missed cards return after a short cool-down so they don't repeat back-to-back.
    if (mem.missed) return now - mem.lastSeen > 60_000 ? 3 + rand() : 0.5 * rand();
    const hoursAgo = (now - mem.lastSeen) / 3_600_000;
    return Math.min(hoursAgo / 72, 1) + 0.5 * rand();
  };

  const ranked = shuffle(pool, rand)
    .map((f) => ({ f, s: score(f) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.f);
  return shuffle(ranked.slice(0, size), rand);
}

/** Cards the player got wrong last time they saw them. */
export function reviewDeck(facts: readonly Fact[], progress: Pick<Progress, "cards">, rand = Math.random): Fact[] {
  return shuffle(
    facts.filter((f) => progress.cards[f.id]?.missed),
    rand,
  ).slice(0, ROUND_SIZE);
}

/** Endless shuffled stream for Blitz; reshuffles when exhausted. */
export function blitzStream(facts: readonly Fact[], discipline: Discipline | "All", rand = Math.random) {
  const pool = discipline === "All" ? facts : facts.filter((f) => f.discipline === discipline);
  let queue: Fact[] = [];
  return (): Fact => {
    if (queue.length === 0) queue = shuffle(pool, rand);
    return queue.shift()!;
  };
}

import type { Fact, Progress, RoundResult } from "./types";
import { newlyEarned, type Achievement } from "./achievements";

export function emptyProgress(): Progress {
  return {
    version: 1,
    xp: 0,
    cards: {},
    disciplines: {},
    bestStreak: 0,
    blitzHigh: 0,
    roundsPlayed: 0,
    daily: {},
    dailyStreak: 0,
    lastDailyNumber: 0,
    achievements: [],
  };
}

/** Accepts anything from storage and returns a valid Progress. */
export function normalizeProgress(raw: unknown): Progress {
  const base = emptyProgress();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<Progress>;
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);
  return {
    ...base,
    xp: num(r.xp, 0),
    cards: r.cards && typeof r.cards === "object" ? r.cards : {},
    disciplines: r.disciplines && typeof r.disciplines === "object" ? r.disciplines : {},
    bestStreak: num(r.bestStreak, 0),
    blitzHigh: num(r.blitzHigh, 0),
    roundsPlayed: num(r.roundsPlayed, 0),
    daily: r.daily && typeof r.daily === "object" ? r.daily : {},
    dailyStreak: num(r.dailyStreak, 0),
    lastDailyNumber: num(r.lastDailyNumber, 0),
    achievements: Array.isArray(r.achievements) ? r.achievements.filter((a) => typeof a === "string") : [],
  };
}

export function recordAnswer(p: Progress, fact: Fact, correct: boolean, xp: number, streak: number, now = Date.now()): Progress {
  const prev = p.cards[fact.id] ?? { seen: 0, correct: 0, missed: false, lastSeen: 0 };
  const d = p.disciplines[fact.discipline] ?? { answered: 0, correct: 0 };
  return {
    ...p,
    xp: p.xp + xp,
    bestStreak: Math.max(p.bestStreak, streak),
    cards: {
      ...p.cards,
      [fact.id]: { seen: prev.seen + 1, correct: prev.correct + (correct ? 1 : 0), missed: !correct, lastSeen: now },
    },
    disciplines: {
      ...p.disciplines,
      [fact.discipline]: { answered: d.answered + 1, correct: d.correct + (correct ? 1 : 0) },
    },
  };
}

export function finishRound(p: Progress, result: RoundResult): { progress: Progress; earned: Achievement[] } {
  let next: Progress = { ...p, roundsPlayed: p.roundsPlayed + 1 };
  if (result.mode === "blitz") {
    const score = result.answers.filter((a) => a.correct).length;
    next.blitzHigh = Math.max(next.blitzHigh, score);
  }
  if (result.mode === "daily" && result.dailyNumber && !p.daily[result.dailyNumber]) {
    const n = result.dailyNumber;
    next = {
      ...next,
      daily: { ...next.daily, [n]: result.answers.map((a) => (a.correct ? "1" : "0")).join("") },
      dailyStreak: p.lastDailyNumber === n - 1 ? p.dailyStreak + 1 : 1,
      lastDailyNumber: n,
    };
  }
  const earned = newlyEarned(next, result);
  if (earned.length) next = { ...next, achievements: [...next.achievements, ...earned.map((a) => a.id)] };
  return { progress: next, earned };
}

/** Daily streak shown on the home screen: broken if yesterday's daily was skipped. */
export function currentDailyStreak(p: Progress, today: number): number {
  return p.lastDailyNumber >= today - 1 ? p.dailyStreak : 0;
}

/** Adds bonus XP (e.g. from a rewarded ad) without touching card memory. */
export function addXp(p: Progress, xp: number): Progress {
  return { ...p, xp: p.xp + xp };
}

/**
 * Combines two progress records (this device and the cloud copy) without losing either:
 * the larger counter wins, cards and dailies are unioned, and the streak follows the more recent daily.
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const cards = { ...a.cards };
  for (const [id, mem] of Object.entries(b.cards)) {
    const mine = cards[id];
    if (!mine) cards[id] = mem;
    else {
      const newer = mem.lastSeen > mine.lastSeen ? mem : mine;
      cards[id] = { ...newer, seen: Math.max(mine.seen, mem.seen), correct: Math.max(mine.correct, mem.correct) };
    }
  }
  const disciplines = { ...a.disciplines };
  for (const [d, st] of Object.entries(b.disciplines) as [keyof Progress["disciplines"], Progress["disciplines"][keyof Progress["disciplines"]]][]) {
    const mine = disciplines[d];
    if (st && (!mine || st.answered > mine.answered)) disciplines[d] = st;
  }
  const streakSource =
    a.lastDailyNumber !== b.lastDailyNumber ? (a.lastDailyNumber > b.lastDailyNumber ? a : b) : a.dailyStreak >= b.dailyStreak ? a : b;
  return {
    version: 1,
    xp: Math.max(a.xp, b.xp),
    cards,
    disciplines,
    bestStreak: Math.max(a.bestStreak, b.bestStreak),
    blitzHigh: Math.max(a.blitzHigh, b.blitzHigh),
    roundsPlayed: Math.max(a.roundsPlayed, b.roundsPlayed),
    daily: { ...b.daily, ...a.daily },
    dailyStreak: streakSource.dailyStreak,
    lastDailyNumber: streakSource.lastDailyNumber,
    achievements: [...new Set([...a.achievements, ...b.achievements])],
  };
}

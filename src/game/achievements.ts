import type { Progress, RoundResult } from "./types";
import { DISCIPLINES } from "./types";
import { levelFromXp } from "./xp";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  earned: (p: Progress, last?: RoundResult) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-round", title: "First Lesson", description: "Finish your first round.", earned: (p) => p.roundsPlayed >= 1 },
  { id: "perfect", title: "Flawless", description: "Get every card right in a 10-card round.", earned: (_p, r) => !!r && r.mode !== "blitz" && r.answers.length >= 10 && r.answers.every((a) => a.correct) },
  { id: "streak-10", title: "On Fire", description: "Answer 10 in a row correctly.", earned: (p) => p.bestStreak >= 10 },
  { id: "streak-25", title: "Unstoppable", description: "Answer 25 in a row correctly.", earned: (p) => p.bestStreak >= 25 },
  { id: "blitz-15", title: "Lightning Mind", description: "Score 15+ in a single Blitz.", earned: (p) => p.blitzHigh >= 15 },
  { id: "daily-3", title: "Habit Forming", description: "Play the Daily Challenge 3 days in a row.", earned: (p) => p.dailyStreak >= 3 },
  { id: "daily-7", title: "Week of Wisdom", description: "Play the Daily Challenge 7 days in a row.", earned: (p) => p.dailyStreak >= 7 },
  { id: "all-disciplines", title: "True Polymath", description: "Answer a card in all 10 disciplines.", earned: (p) => DISCIPLINES.every((d) => (p.disciplines[d]?.answered ?? 0) > 0) },
  { id: "level-5", title: "Apprentice", description: "Reach level 5.", earned: (p) => levelFromXp(p.xp).level >= 5 },
  { id: "century", title: "Centurion", description: "Answer 100 different cards.", earned: (p) => Object.keys(p.cards).length >= 100 },
];

/** Returns achievements newly earned by this progress state. */
export function newlyEarned(p: Progress, last?: RoundResult): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !p.achievements.includes(a.id) && a.earned(p, last));
}

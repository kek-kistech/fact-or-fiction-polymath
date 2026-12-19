import type { Mode } from "./types";

export const LEVEL_TITLES = [
  "Curious Mind",
  "Fact Finder",
  "Myth Buster",
  "Discipline Explorer",
  "Polymath Apprentice",
  "Knowledge Keeper",
  "Scholar",
  "Sage",
  "Grand Scholar",
  "Polymath",
] as const;

/** XP for one correct answer: base by difficulty, streak bonus (capped), mode bonus. */
export function xpForCorrect(difficulty: 1 | 2 | 3, streak: number, mode: Mode): number {
  const base = difficulty === 1 ? 10 : difficulty === 2 ? 15 : 20;
  const streakBonus = Math.min(Math.max(streak - 1, 0), 5) * 2;
  const modeBonus = mode === "blitz" ? 5 : mode === "daily" ? 5 : 0;
  return base + streakBonus + modeBonus;
}

/** Total XP needed to *reach* a level. Level 1 = 0 XP; each level costs 100 more than the last. */
export function xpToReach(level: number): number {
  const n = level - 1;
  return 50 * n * (n + 3);
}

export interface LevelInfo {
  level: number;
  title: string;
  intoLevel: number;
  levelSize: number;
  progress: number;
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  while (xpToReach(level + 1) <= xp) level++;
  const start = xpToReach(level);
  const levelSize = xpToReach(level + 1) - start;
  const intoLevel = xp - start;
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    intoLevel,
    levelSize,
    progress: intoLevel / levelSize,
  };
}

/** Roman numerals for level badges (DESIGN.md: "Use Roman numerals for levels"). */
export function toRoman(n: number): string {
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  let rest = Math.max(1, Math.floor(n));
  for (const [value, glyph] of table) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

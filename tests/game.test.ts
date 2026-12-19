import { describe, expect, it } from "vitest";
import { FACTS } from "../src/data";
import { DISCIPLINES } from "../src/game/types";
import { dailyDeck, dailyNumber, DAILY_SIZE, formatCountdown } from "../src/game/daily";
import { buildDeck, reviewDeck } from "../src/game/deck";
import { levelFromXp, toRoman, xpForCorrect, xpToReach } from "../src/game/xp";
import { emptyProgress, finishRound, normalizeProgress, recordAnswer, currentDailyStreak, mergeProgress } from "../src/game/progress";
import { mulberry32 } from "../src/game/rng";
import { dailyShareText, shareText } from "../src/game/share";

describe("fact bank", () => {
  it("has unique ids and statements", () => {
    expect(new Set(FACTS.map((f) => f.id)).size).toBe(FACTS.length);
    expect(new Set(FACTS.map((f) => f.statement.toLowerCase())).size).toBe(FACTS.length);
  });
  it("covers every discipline with a healthy mix of facts and fictions", () => {
    for (const d of DISCIPLINES) {
      const cards = FACTS.filter((f) => f.discipline === d);
      expect(cards.length, d).toBeGreaterThanOrEqual(12);
      expect(cards.some((f) => f.isFact) && cards.some((f) => !f.isFact), d).toBe(true);
    }
  });
  it("gives every card artwork", () => {
    for (const f of FACTS) expect(f.image || f.motif, f.id).toBeTruthy();
  });
});

describe("daily challenge", () => {
  it("is the same deck for everyone on the same day", () => {
    expect(dailyDeck(FACTS, 42).map((f) => f.id)).toEqual(dailyDeck(FACTS, 42).map((f) => f.id));
  });
  it("differs between days and has 10 unique cards", () => {
    const a = dailyDeck(FACTS, 1);
    const b = dailyDeck(FACTS, 2);
    expect(a).toHaveLength(DAILY_SIZE);
    expect(new Set(a.map((f) => f.id)).size).toBe(DAILY_SIZE);
    expect(a.map((f) => f.id)).not.toEqual(b.map((f) => f.id));
  });
  it("balances facts and fictions", () => {
    for (let d = 1; d < 50; d++) {
      const t = dailyDeck(FACTS, d).filter((f) => f.isFact).length;
      expect(t).toBeGreaterThanOrEqual(4);
      expect(t).toBeLessThanOrEqual(6);
    }
  });
  it("numbers days by local date", () => {
    expect(dailyNumber(new Date(2026, 11, 1, 0, 5))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 1, 23, 55))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 2, 8))).toBe(2);
    expect(dailyNumber(new Date(2027, 0, 1, 8))).toBe(32);
  });
});

describe("deck builder", () => {
  it("prefers unseen cards and filters by discipline", () => {
    let p = emptyProgress();
    const science = FACTS.filter((f) => f.discipline === "Science");
    for (const f of science.slice(0, 8)) p = recordAnswer(p, f, true, 10, 1, 0);
    const deck = buildDeck(FACTS, p, { discipline: "Science", rand: mulberry32(1), now: 1_000 });
    expect(deck.every((f) => f.discipline === "Science")).toBe(true);
    const unseen = deck.filter((f) => !p.cards[f.id]).length;
    expect(unseen).toBe(Math.min(10, science.length - 8));
  });
  it("brings missed cards back after a cool-down", () => {
    let p = emptyProgress();
    const target = FACTS[5];
    for (const f of FACTS) p = recordAnswer(p, f, f.id !== target.id, 0, 0, 0);
    const deck = buildDeck(FACTS, p, { discipline: "All", rand: mulberry32(3), now: 10 * 60_000 });
    expect(deck.map((f) => f.id)).toContain(target.id);
    expect(reviewDeck(FACTS, p).map((f) => f.id)).toEqual([target.id]);
  });
});

describe("xp and levels", () => {
  it("rewards difficulty and streaks, with a cap", () => {
    expect(xpForCorrect(1, 1, "classic")).toBe(10);
    expect(xpForCorrect(3, 1, "classic")).toBe(20);
    expect(xpForCorrect(1, 50, "classic")).toBe(xpForCorrect(1, 6, "classic"));
  });
  it("has an increasing level curve", () => {
    expect(xpToReach(1)).toBe(0);
    expect(xpToReach(2)).toBe(200);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(199).level).toBe(1);
    expect(levelFromXp(200).level).toBe(2);
    expect(xpToReach(3) - xpToReach(2)).toBeGreaterThan(xpToReach(2) - xpToReach(1));
  });
});

describe("progress", () => {
  it("survives corrupted storage", () => {
    expect(normalizeProgress(null).xp).toBe(0);
    expect(normalizeProgress({ xp: -5, achievements: "nope" }).achievements).toEqual([]);
    expect(normalizeProgress({ xp: 120 }).xp).toBe(120);
  });
  it("tracks the daily streak and only counts the first play per day", () => {
    let p = emptyProgress();
    const round = (n: number) => ({ mode: "daily" as const, discipline: "All" as const, answers: [{ factId: "x", correct: true, xp: 10 }], bestStreak: 1, xp: 10, dailyNumber: n });
    p = finishRound(p, round(10)).progress;
    p = finishRound(p, round(11)).progress;
    p = finishRound(p, round(11)).progress;
    expect(p.dailyStreak).toBe(2);
    expect(currentDailyStreak(p, 12)).toBe(2);
    expect(currentDailyStreak(p, 13)).toBe(0);
    p = finishRound(p, round(14)).progress;
    expect(p.dailyStreak).toBe(1);
  });
  it("awards achievements once", () => {
    const r = { mode: "classic" as const, discipline: "All" as const, answers: Array(10).fill({ factId: "x", correct: true, xp: 10 }), bestStreak: 10, xp: 100 };
    const first = finishRound({ ...emptyProgress(), bestStreak: 10 }, r);
    expect(first.earned.map((a) => a.id)).toEqual(expect.arrayContaining(["first-round", "perfect", "streak-10"]));
    expect(finishRound(first.progress, r).earned.map((a) => a.id)).not.toContain("perfect");
  });
});

describe("share text", () => {
  it("renders an emoji grid without spoilers", () => {
    const t = shareText({ mode: "daily", discipline: "All", dailyNumber: 7, answers: [{ factId: "a", correct: true, xp: 1 }, { factId: "b", correct: false, xp: 0 }], bestStreak: 1, xp: 1 }, "https://x.test");
    expect(t).toContain("Daily #7 · 1/2");
    expect(t).toContain("🟩🟥");
    expect(t).not.toContain("statement");
  });
});

import { checkSubmission } from "../src/screens/SubmitFact";
describe("fact submissions", () => {
  const good = { discipline: "Science" as const, statement: "Honey found in ancient Egyptian tombs was still edible.", isFact: true, explanation: "Honey's low moisture and acidity stop microbes from growing, so it keeps for thousands of years.", source: "https://example.org/honey" };
  it("accepts a complete submission", () => expect(checkSubmission(good)).toEqual([]));
  it("rejects questions, missing sources and duplicates", () => {
    expect(checkSubmission({ ...good, statement: "Is honey edible forever?" }).length).toBeGreaterThan(0);
    expect(checkSubmission({ ...good, source: "my teacher" }).length).toBe(1);
    expect(checkSubmission({ ...good, statement: FACTS[0].statement })).toContain("That card is already in the game.");
  });
});

describe("home helpers", () => {
  it("formats levels as Roman numerals", () => {
    expect([1, 3, 4, 9, 14, 40].map(toRoman)).toEqual(["I", "III", "IV", "IX", "XIV", "XL"]);
  });

  it("formats the daily countdown without empty hours", () => {
    expect(formatCountdown(6 * 3_600_000 + 12 * 60_000)).toBe("6h 12m");
    expect(formatCountdown(42 * 60_000 + 5_000)).toBe("42m");
    expect(formatCountdown(30_000)).toBe("under a minute");
  });

  it("rebuilds the daily share grid from the stored result", () => {
    expect(dailyShareText(19, "1101", "https://x.test/")).toBe("Fact or Fiction: Polymath · Daily #19 · 3/4\n🟩🟩🟥🟩\nhttps://x.test/");
  });
});

describe("cloud merge", () => {
  it("keeps the best of both devices", () => {
    const phone = {
      ...emptyProgress(),
      xp: 300,
      blitzHigh: 9,
      cards: { a: { seen: 2, correct: 1, missed: true, lastSeen: 10 } },
      daily: { "18": "1111111111" },
      dailyStreak: 3,
      lastDailyNumber: 18,
      achievements: ["first"],
    };
    const cloud = {
      ...emptyProgress(),
      xp: 500,
      blitzHigh: 4,
      cards: { a: { seen: 1, correct: 1, missed: false, lastSeen: 20 }, b: { seen: 1, correct: 1, missed: false, lastSeen: 5 } },
      daily: { "19": "1010101010" },
      dailyStreak: 1,
      lastDailyNumber: 19,
      achievements: ["blitz"],
    };
    const m = mergeProgress(phone, cloud);
    expect(m.xp).toBe(500);
    expect(m.blitzHigh).toBe(9);
    expect(Object.keys(m.cards).sort()).toEqual(["a", "b"]);
    expect(m.cards.a).toEqual({ seen: 2, correct: 1, missed: false, lastSeen: 20 });
    expect(Object.keys(m.daily).sort()).toEqual(["18", "19"]);
    expect([m.dailyStreak, m.lastDailyNumber]).toEqual([1, 19]);
    expect(m.achievements.sort()).toEqual(["blitz", "first"]);
  });
});

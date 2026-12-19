import type { RoundResult } from "./types";

export function shareText(r: RoundResult, url: string): string {
  const correct = r.answers.filter((a) => a.correct).length;
  const grid = r.answers.map((a) => (a.correct ? "🟩" : "🟥")).join("");
  const head =
    r.mode === "daily"
      ? `Fact or Fiction: Polymath · Daily #${r.dailyNumber} · ${correct}/${r.answers.length}`
      : r.mode === "blitz"
        ? `Fact or Fiction: Polymath · ⚡ Blitz · ${correct} correct in 60s`
        : `Fact or Fiction: Polymath · ${r.discipline === "All" ? "Mixed" : r.discipline} · ${correct}/${r.answers.length}`;
  const lines = [head, r.mode === "blitz" ? grid.slice(0, 30) : grid];
  if (r.bestStreak >= 3) lines.push(`🔥 Best streak: ${r.bestStreak}`);
  lines.push(url);
  return lines.join("\n");
}

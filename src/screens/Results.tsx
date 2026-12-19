import { useState } from "react";
import type { RoundResult } from "../game/types";
import type { Achievement } from "../game/achievements";
import { FACTS_BY_ID } from "../data";
import { shareText } from "../game/share";
import { shareResult } from "../platform/share";
import { rewardedAvailable, showRewarded } from "../platform/ads";
import { SITE_URL } from "../platform/config";
import { addXp } from "../game/progress";
import { useStore } from "../store";
import { Button, LevelBar } from "../components/ui";

export function Results({
  result,
  earned,
  leveledUp,
  onAgain,
  onHome,
  toast,
}: {
  result: RoundResult;
  earned: Achievement[];
  leveledUp: boolean;
  onAgain: () => void;
  onHome: () => void;
  toast: (m: string) => void;
}) {
  const { progress, updateProgress, isPro } = useStore();
  const [doubled, setDoubled] = useState(false);
  const correct = result.answers.filter((a) => a.correct).length;
  const n = result.answers.length;
  const pct = n ? correct / n : 0;
  const missed = result.answers.filter((a) => !a.correct).map((a) => FACTS_BY_ID.get(a.factId)!).filter(Boolean);
  const headline = result.mode === "blitz" ? `${correct} correct` : pct === 1 ? "Flawless!" : pct >= 0.8 ? "Brilliant!" : pct >= 0.5 ? "Nicely done" : "Keep learning";
  const canDouble = !doubled && result.xp > 0 && (isPro || rewardedAvailable());

  const doubleXp = async () => {
    const ok = isPro || (await showRewarded());
    if (ok) {
      updateProgress((p) => addXp(p, result.xp));
      setDoubled(true);
      toast(`+${result.xp} bonus XP`);
    }
  };

  const share = async () => {
    const r = await shareResult(shareText(result, SITE_URL));
    if (r === "copied") toast("Result copied to clipboard");
    if (r === "failed") toast("Couldn't share right now");
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="text-center">
        <div className="text-5xl">{result.mode === "blitz" ? "⚡" : pct === 1 ? "🏆" : pct >= 0.5 ? "🎓" : "📖"}</div>
        <h1 className="font-display mt-3 text-3xl font-bold">{headline}</h1>
        <p className="mt-1 text-slate-400">
          {result.mode === "blitz" ? `out of ${n} answered in 60 seconds` : `${correct} of ${n} correct`}
          {result.bestStreak >= 2 && ` · best streak ${result.bestStreak}`}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-1" aria-label="Answer grid">
          {result.answers.slice(0, 40).map((a, i) => (
            <span key={i} className={`h-5 w-5 rounded-md ${a.correct ? "bg-emerald-500" : "bg-rose-500"}`} />
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-slate-300">XP earned</span>
          <span className="text-xl font-bold tabular-nums text-amber-300">+{result.xp * (doubled ? 2 : 1)}</span>
        </div>
        <LevelBar xp={progress.xp} />
        {leveledUp && <p className="mt-3 text-center font-semibold text-amber-300">⬆️ Level up!</p>}
        {canDouble && (
          <Button variant="secondary" className="mt-4 w-full" onClick={doubleXp}>
            {isPro ? "✨ Claim Pro bonus: double XP" : "▶️ Watch an ad to double XP"}
          </Button>
        )}
      </div>

      {earned.length > 0 && (
        <div className="mt-4 space-y-2">
          {earned.map((a) => (
            <div key={a.id} className="animate-pop flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3">
              <span className="text-3xl">{a.icon}</span>
              <div>
                <p className="font-semibold text-amber-200">Achievement: {a.title}</p>
                <p className="text-sm text-slate-300">{a.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {missed.length > 0 && (
        <details className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <summary className="cursor-pointer font-semibold">Learn from {missed.length} missed card{missed.length > 1 ? "s" : ""}</summary>
          <ul className="mt-3 space-y-3">
            {missed.map((f, i) => (
              <li key={`${f.id}-${i}`} className="border-t border-white/10 pt-3 text-sm">
                <p className="font-medium text-white">{f.statement}</p>
                <p className="mt-1 text-slate-300">
                  <span className={f.isFact ? "text-emerald-300" : "text-rose-300"}>{f.isFact ? "Fact." : "Fiction."}</span> {f.explanation}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-auto grid gap-3 pt-6">
        <Button onClick={share}>Share result</Button>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" className={result.mode === "daily" ? "col-span-2" : ""} onClick={onHome}>
            Home
          </Button>
          {result.mode !== "daily" && (
            <Button variant="secondary" onClick={onAgain}>
              Play again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

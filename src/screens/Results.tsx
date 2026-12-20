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
import { AchievementSeal, BookmarkIcon, CheckIcon, CloseIcon, HourglassIcon, LaurelIcon, RevisitIcon, RuleOrnament } from "../components/icons";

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
  const headline = result.mode === "blitz" ? `${correct} correct` : pct === 1 ? "Flawless" : pct >= 0.8 ? "Brilliant" : pct >= 0.5 ? "Nicely done" : "Keep learning";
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

  const HeadIcon = result.mode === "blitz" ? HourglassIcon : pct === 1 ? LaurelIcon : pct >= 0.5 ? BookmarkIcon : RevisitIcon;

  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full border border-brass/50 text-brass">
          <HeadIcon size={32} />
        </span>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-parchment">{headline}</h1>
        <p className="mt-1 text-stone">
          {result.mode === "blitz" ? `out of ${n} answered in 60 seconds` : `${correct} of ${n} correct`}
          {result.bestStreak >= 2 && ` · best streak ${result.bestStreak}`}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-1" role="img" aria-label={`${correct} correct, ${n - correct} wrong`}>
          {result.answers.slice(0, 40).map((a, i) => (
            <span
              key={i}
              className={`grid size-5 place-items-center rounded-[4px] ${a.correct ? "bg-emerald text-parchment" : "bg-terracotta text-parchment"}`}
            >
              {a.correct ? <CheckIcon size={13} strokeWidth={2} /> : <CloseIcon size={12} strokeWidth={2} />}
            </span>
          ))}
        </div>
        <RuleOrnament width={56} className="mx-auto mt-5 text-brass/70" />
      </div>

      <section className="mt-5 rounded-2xl border border-ash/60 bg-gallery p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-stone">XP earned</span>
          <span className="font-serif text-2xl font-semibold text-brass tabular-nums">+{result.xp * (doubled ? 2 : 1)}</span>
        </div>
        <LevelBar xp={progress.xp} />
        {leveledUp && <p className="mt-3 text-center font-serif text-lg font-semibold text-brass">Level up</p>}
        {canDouble && (
          <Button variant="secondary" className="mt-4 w-full" onClick={doubleXp}>
            {isPro ? "Claim Pro bonus: double XP" : "Watch an ad to double XP"}
          </Button>
        )}
      </section>

      {earned.length > 0 && (
        <ul className="mt-4 space-y-2">
          {earned.map((a) => (
            <li key={a.id} className="animate-pop flex items-center gap-3 rounded-2xl border border-brass/40 bg-gallery p-3">
              <AchievementSeal id={a.id} />
              <div>
                <p className="font-semibold text-parchment">
                  <span className="text-brass">Achievement:</span> {a.title}
                </p>
                <p className="text-sm text-stone">{a.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {missed.length > 0 && (
        <details className="mt-4 rounded-2xl border border-ash/60 bg-gallery p-4">
          <summary className="min-h-6 cursor-pointer font-semibold text-parchment">
            Learn from {missed.length} missed card{missed.length > 1 ? "s" : ""}
          </summary>
          <ul className="mt-3 space-y-3">
            {missed.map((f, i) => (
              <li key={`${f.id}-${i}`} className="border-t border-ash/50 pt-3 text-sm">
                <p className="font-serif text-base text-parchment">{f.statement}</p>
                <p className="mt-1 text-parchment/80">
                  <span className={`mr-1.5 rounded px-1.5 py-0.5 text-xs font-semibold text-parchment ${f.isFact ? "bg-emerald" : "bg-terracotta"}`}>
                    {f.isFact ? "Fact" : "Fiction"}
                  </span>
                  {f.explanation}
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
    </main>
  );
}

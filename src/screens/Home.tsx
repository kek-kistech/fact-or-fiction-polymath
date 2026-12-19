import { useEffect, useState } from "react";
import { DISCIPLINES, type Discipline } from "../game/types";
import { dailyNumber, msUntilNextDaily } from "../game/daily";
import { currentDailyStreak } from "../game/progress";
import { FACTS } from "../data";
import { DISCIPLINE_META } from "../disciplines";
import { useStore } from "../store";
import { Button, LevelBar, Sheet } from "../components/ui";
import type { PlayConfig } from "./Play";

function useCountdown() {
  const [ms, setMs] = useState(msUntilNextDaily());
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilNextDaily()), 30_000);
    return () => clearInterval(id);
  }, []);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${m}m`;
}

export function Home({ onPlay, onPro, onSubmitFact }: { onPlay: (c: PlayConfig) => void; onPro: () => void; onSubmitFact: () => void }) {
  const { progress, isPro } = useStore();
  const [picker, setPicker] = useState<null | "classic" | "blitz">(null);
  const today = dailyNumber();
  const todays = progress.daily[today];
  const streak = currentDailyStreak(progress, today);
  const countdown = useCountdown();
  const missedCount = FACTS.filter((f) => progress.cards[f.id]?.missed).length;
  const seen = Object.keys(progress.cards).length;

  const pick = (d: Discipline | "All") => {
    const mode = picker!;
    setPicker(null);
    onPlay({ mode, discipline: d });
  };

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-amber-300/90">Fact or Fiction</p>
          <h1 className="font-display text-3xl font-bold leading-tight">Polymath</h1>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center" title="Daily streak">
            <div className="text-lg font-bold tabular-nums text-orange-300">🔥 {streak}</div>
            <div className="text-[11px] text-slate-400">day streak</div>
          </div>
        </div>
      </header>

      <div className="mt-5">
        <LevelBar xp={progress.xp} />
      </div>

      {/* DAILY CHALLENGE */}
      <section className="relative mt-6 overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/25 via-amber-700/10 to-transparent p-5">
        <div className="absolute -right-6 -top-6 text-[110px] opacity-15">🌅</div>
        <p className="text-[13px] font-semibold text-amber-300">Daily Challenge #{today}</p>
        {todays ? (
          <>
            <h2 className="font-display mt-1 text-2xl font-bold">
              {todays.split("").filter((c) => c === "1").length}/{todays.length} today
            </h2>
            <div className="mt-2 flex gap-1">
              {todays.split("").map((c, i) => (
                <span key={i} className={`h-4 w-4 rounded ${c === "1" ? "bg-emerald-500" : "bg-rose-500"}`} />
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-300">Next challenge in {countdown}</p>
          </>
        ) : (
          <>
            <h2 className="font-display mt-1 text-2xl font-bold">10 cards. Same for everyone.</h2>
            <p className="mt-1 text-sm text-slate-300">Keep your streak alive and compare scores with friends.</p>
            <Button className="mt-4 w-full text-lg" onClick={() => onPlay({ mode: "daily", discipline: "All", dailyNumber: today })}>
              Play today's challenge
            </Button>
          </>
        )}
      </section>

      {/* MODES */}
      <section className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setPicker("classic")} className="rounded-3xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10 active:scale-[0.98]">
          <div className="text-3xl">🎯</div>
          <h3 className="mt-2 font-semibold">Classic</h3>
          <p className="text-[13px] text-slate-400">10 cards, learn as you go</p>
        </button>
        <button type="button" onClick={() => setPicker("blitz")} className="rounded-3xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10 active:scale-[0.98]">
          <div className="text-3xl">⚡</div>
          <h3 className="mt-2 font-semibold">Blitz</h3>
          <p className="text-[13px] text-slate-400">60 seconds · best {progress.blitzHigh}</p>
        </button>
      </section>

      <button
        type="button"
        onClick={() => onPlay({ mode: "review", discipline: "All" })}
        disabled={missedCount === 0}
        className="mt-3 flex w-full items-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10 active:scale-[0.99] disabled:opacity-50"
      >
        <div className="text-3xl">🔁</div>
        <div className="flex-1">
          <h3 className="font-semibold">
            Review mistakes
          </h3>
          <p className="text-[13px] text-slate-400">{missedCount ? `${missedCount} card${missedCount > 1 ? "s" : ""} to revisit` : "Nothing to review yet"}</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => (isPro ? onSubmitFact() : onPro())}
        className="mt-3 flex w-full items-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10 active:scale-[0.99]"
      >
        <div className="text-3xl">✍️</div>
        <div className="flex-1">
          <h3 className="font-semibold">
            Submit a fact {!isPro && <span className="ml-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">PRO</span>}
          </h3>
          <p className="text-[13px] text-slate-400">Suggest a card for the developer to review</p>
        </div>
      </button>

      <p className="mt-6 text-center text-[13px] text-slate-500">
        {seen} of {FACTS.length} cards discovered
      </p>

      <Sheet open={!!picker} onClose={() => setPicker(null)} title={picker === "blitz" ? "Blitz: choose a subject" : "Choose a discipline"}>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => pick("All")} className="col-span-2 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3.5 text-left font-semibold text-amber-200 hover:bg-amber-400/20">
            🌐 Mixed: all disciplines
          </button>
          {DISCIPLINES.map((d) => {
            const st = progress.disciplines[d];
            const pct = st?.answered ? Math.round((st.correct / st.answered) * 100) : null;
            return (
              <button key={d} type="button" onClick={() => pick(d)} className="rounded-2xl border border-white/10 bg-white/5 p-3 text-left hover:bg-white/10">
                <div className="text-sm font-semibold">
                  {DISCIPLINE_META[d].icon} {d}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{pct === null ? "Not played" : `${pct}% mastery`}</div>
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

import { DISCIPLINES } from "../game/types";
import { ACHIEVEMENTS } from "../game/achievements";
import { FACTS } from "../data";
import { DISCIPLINE_META } from "../disciplines";
import { useStore } from "../store";
import { LevelBar } from "../components/ui";

export function Stats() {
  const { progress } = useStore();
  const answered = Object.values(progress.disciplines).reduce((s, d) => s + (d?.answered ?? 0), 0);
  const correct = Object.values(progress.disciplines).reduce((s, d) => s + (d?.correct ?? 0), 0);
  const tiles = [
    { label: "Accuracy", value: answered ? `${Math.round((correct / answered) * 100)}%` : "–" },
    { label: "Answered", value: answered.toLocaleString() },
    { label: "Best streak", value: progress.bestStreak },
    { label: "Blitz best", value: progress.blitzHigh },
  ];
  return (
    <div className="flex-1 overflow-y-auto px-5 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">Your progress</h1>
      <div className="mt-4">
        <LevelBar xp={progress.xp} />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-2xl font-bold tabular-nums">{t.value}</div>
            <div className="text-[13px] text-slate-400">{t.label}</div>
          </div>
        ))}
      </div>

      <h2 className="font-display mt-8 text-xl font-bold">Discipline mastery</h2>
      <ul className="mt-3 space-y-3">
        {DISCIPLINES.map((d) => {
          const st = progress.disciplines[d];
          const total = FACTS.filter((f) => f.discipline === d).length;
          const found = FACTS.filter((f) => f.discipline === d && progress.cards[f.id]).length;
          const pct = st?.answered ? Math.round((st.correct / st.answered) * 100) : 0;
          return (
            <li key={d} className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-semibold">
                  {DISCIPLINE_META[d].icon} {d}
                </span>
                <span className="tabular-nums text-slate-400">
                  {st?.answered ? `${pct}%` : "–"} · {found}/{total} cards
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: DISCIPLINE_META[d].accent }} />
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className="font-display mt-8 text-xl font-bold">
        Achievements <span className="text-base font-normal text-slate-400">{progress.achievements.length}/{ACHIEVEMENTS.length}</span>
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const got = progress.achievements.includes(a.id);
          return (
            <li key={a.id} className={`rounded-2xl border p-3 ${got ? "border-amber-400/40 bg-amber-400/10" : "border-white/10 bg-white/5 opacity-55"}`}>
              <div className={`text-2xl ${got ? "" : "grayscale"}`}>{a.icon}</div>
              <div className="mt-1 text-sm font-semibold">{a.title}</div>
              <div className="text-xs text-slate-400">{a.description}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

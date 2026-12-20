import { DISCIPLINES } from "../game/types";
import { ACHIEVEMENTS } from "../game/achievements";
import { FACTS } from "../data";
import { DISCIPLINE_META } from "../disciplines";
import { useStore } from "../store";
import { LevelBar } from "../components/ui";
import { AchievementSeal, DisciplineIcon } from "../components/icons";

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
    <main className="flex-1 overflow-y-auto px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28">
      <h1 className="font-serif text-3xl font-semibold tracking-[-0.02em] text-parchment">Your progress</h1>
      <div className="mt-4">
        <LevelBar xp={progress.xp} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col-reverse rounded-2xl border border-ash/60 bg-gallery p-4">
            <dt className="text-[13px] text-stone">{t.label}</dt>
            <dd className="font-serif text-2xl font-semibold text-parchment tabular-nums">{t.value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 font-serif text-xl font-semibold text-parchment">Disciplines</h2>
      <p className="mt-0.5 text-[13px] text-stone">Accuracy and cards discovered in each one.</p>
      <ul className="mt-3 space-y-2">
        {DISCIPLINES.map((d) => {
          const st = progress.disciplines[d];
          const total = FACTS.filter((f) => f.discipline === d).length;
          const found = FACTS.filter((f) => f.discipline === d && progress.cards[f.id]).length;
          const pct = st?.answered ? Math.round((st.correct / st.answered) * 100) : 0;
          return (
            <li key={d} className="rounded-2xl border border-ash/60 bg-gallery p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 font-semibold text-parchment">
                  <DisciplineIcon discipline={d} size={20} style={{ color: DISCIPLINE_META[d].accent }} />
                  {d}
                </span>
                <span className="text-stone tabular-nums">
                  {st?.answered ? `${pct}%` : "–"} · {found}/{total} cards
                </span>
              </div>
              <div
                className="h-1 overflow-hidden rounded-sm bg-ash/50"
                role="progressbar"
                aria-label={`${d} accuracy`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <div className="h-full" style={{ width: `${pct}%`, background: DISCIPLINE_META[d].accent }} />
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-8 font-serif text-xl font-semibold text-parchment">
        Achievements{" "}
        <span className="font-sans text-base font-normal text-stone tabular-nums">
          {progress.achievements.length}/{ACHIEVEMENTS.length}
        </span>
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const got = progress.achievements.includes(a.id);
          return (
            <li key={a.id} className={`rounded-2xl border p-3 ${got ? "border-brass/40 bg-gallery" : "border-ash/50 bg-gallery/60"}`}>
              <AchievementSeal id={a.id} earned={got} size={40} />
              <div className={`mt-2 text-sm font-semibold ${got ? "text-parchment" : "text-stone"}`}>
                {a.title}
                <span className="sr-only">{got ? " (earned)" : " (not yet earned)"}</span>
              </div>
              <div className="text-xs text-stone">{a.description}</div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

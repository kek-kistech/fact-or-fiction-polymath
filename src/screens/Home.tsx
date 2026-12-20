import { useEffect, useState } from "react";
import { DISCIPLINES, type Discipline } from "../game/types";
import { dailyDeck, dailyNumber, formatCountdown, msUntilNextDaily } from "../game/daily";
import { currentDailyStreak } from "../game/progress";
import { FACTS, IMAGE_CREDITS } from "../data";
import { DISCIPLINE_META } from "../disciplines";
import { useStore } from "../store";
import { levelFromXp, toRoman } from "../game/xp";
import { dailyShareText } from "../game/share";
import { shareResult } from "../platform/share";
import { SITE_URL, cloudEnabled } from "../platform/config";
import { arena, formatLeft, timeLeft, type LobbyInfo } from "../platform/arena";
import { ThemeIcon } from "./Arena";
import { Button, Sheet } from "../components/ui";
import { ArchiveIcon, BookmarkIcon, LaurelIcon, CompassIcon, DisciplineIcon, FlameIcon, HourglassIcon, QuillIcon, RevisitIcon, RuleOrnament } from "../components/icons";
import type { PlayConfig } from "./Play";

function useCountdown() {
  const [ms, setMs] = useState(msUntilNextDaily());
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilNextDaily()), 30_000);
    return () => clearInterval(id);
  }, []);
  return formatCountdown(ms);
}

/** The live arena for the Home card: polled every 30 seconds, ticking every second. */
function useLobby() {
  const [lobby, setLobby] = useState<(LobbyInfo & { fetchedAt: number }) | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!cloudEnabled) return;
    const load = () => void arena.lobby().then((l) => l && setLobby({ ...l, fetchedAt: Date.now() }), () => {});
    load();
    const poll = setInterval(() => document.visibilityState === "visible" && load(), 30_000);
    const clock = setInterval(() => tick((n) => n + 1), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, []);
  return lobby;
}

interface HomeProps {
  onPlay: (c: PlayConfig) => void;
  onPro: () => void;
  onSubmitFact: () => void;
  onHowToPlay: () => void;
  onAccount: () => void;
  onArena: () => void;
  toast: (m: string) => void;
}

export function Home({ onPlay, onPro, onSubmitFact, onHowToPlay, onAccount, onArena, toast }: HomeProps) {
  const { progress, isPro, settings, updateSettings, cloud } = useStore();
  const [picker, setPicker] = useState<null | "classic" | "blitz">(null);
  const today = dailyNumber();
  const todays = progress.daily[today];
  const streak = currentDailyStreak(progress, today);
  const countdown = useCountdown();
  const lobby = useLobby();
  const live = lobby?.arena && timeLeft(lobby.arena.closes_at, lobby.now, lobby.fetchedAt) > 0 ? lobby.arena : null;
  const liveLeft = live && lobby ? timeLeft(live.closes_at, lobby.now, lobby.fetchedAt) : 0;
  const missedCount = FACTS.filter((f) => progress.cards[f.id]?.missed).length;
  const seen = Object.keys(progress.cards).length;
  const level = levelFromXp(progress.xp);
  // Today's plate: the first card in today's deck with credited artwork. Only the picture shows, never the statement or verdict.
  const plate = dailyDeck(FACTS, today).find((f) => f.image && IMAGE_CREDITS[f.image]);
  const plateCredit = plate?.image ? IMAGE_CREDITS[plate.image] : undefined;
  const collection = DISCIPLINES.map((d) => {
    const deck = FACTS.filter((f) => f.discipline === d);
    return { d, total: deck.length, found: deck.filter((f) => progress.cards[f.id]).length };
  });

  const firstDaily = Object.keys(progress.daily).length === 0;
  const showCloudInvite = cloud.enabled && !cloud.email && !settings.cloudPromptDismissed;

  const share = async () => {
    if (!todays) return;
    const r = await shareResult(dailyShareText(today, todays, SITE_URL));
    if (r === "copied") toast("Result copied. Paste it anywhere.");
    else if (r === "failed") toast("Couldn't share right now");
  };

  const pick = (d: Discipline | "All") => {
    const mode = picker!;
    setPicker(null);
    onPlay({ mode, discipline: d });
  };

  return (
    <main className="flex-1 overflow-y-auto px-5 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header>
        <div className="flex items-start justify-between gap-3">
          <h1 aria-label="Fact or Fiction: Polymath" className="font-display leading-none">
            {/* Antique title plate: engraved small caps, a swash italic "or", and an engraver's rule. */}
            <span aria-hidden="true" className="flex items-center gap-1.5 text-brass [text-shadow:0_1px_0_rgba(0,0,0,0.65)]">
              <span className="text-[14px] font-semibold uppercase tracking-[0.3em] [font-variation-settings:'opsz'_14,'SOFT'_0,'WONK'_0]">Fact</span>
              <span className="-ml-1 text-[19px] italic text-brass-soft [font-variation-settings:'opsz'_72,'SOFT'_100,'WONK'_1]">or</span>
              <span className="text-[14px] font-semibold uppercase tracking-[0.3em] [font-variation-settings:'opsz'_14,'SOFT'_0,'WONK'_0]">Fiction</span>
              <RuleOrnament width={40} className="ml-0.5 text-brass/70" />
            </span>
            <span
              aria-hidden="true"
              className="mt-1.5 block text-[34px] font-semibold tracking-[-0.02em] text-parchment [font-variation-settings:'opsz'_144,'SOFT'_50,'WONK'_1]"
            >
              Polymath
            </span>
          </h1>
          {streak > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-ash/70 bg-gallery px-3 py-2">
              <FlameIcon size={22} className="text-brass" />
              <div className="leading-tight">
                <div className="text-lg font-bold tabular-nums text-parchment">{streak}</div>
                <div className="text-[11px] text-stone">day streak</div>
              </div>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-baseline justify-between text-[12px]">
          <span className="text-stone">
            Level <span className="font-display font-semibold text-parchment">{toRoman(level.level)}</span> · <span className="text-brass">{level.title}</span>
          </span>
          <span className="tabular-nums text-stone">
            {level.intoLevel} / {level.levelSize} XP
          </span>
        </div>
        <div
          className="mt-2 h-[2px] bg-ash/50"
          role="progressbar"
          aria-label="Experience to next level"
          aria-valuemin={0}
          aria-valuemax={level.levelSize}
          aria-valuenow={level.intoLevel}
        >
          <div className="h-full bg-brass transition-[width] duration-500" style={{ width: `${Math.round(level.progress * 100)}%` }} />
        </div>
      </header>

      {/* DAILY CHALLENGE */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-brass/25 bg-gallery">
        {plate?.image && plateCredit && (
          <figure className="relative h-24 overflow-hidden [@media(min-height:740px)]:h-36 border-b border-brass/20">
            <img
              src={`${import.meta.env.BASE_URL}cards/${plate.image}.webp`}
              alt=""
              draggable={false}
              className="h-full w-full scale-[1.18] object-cover object-[50%_40%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 90% at 50% 45%, transparent 40%, rgba(12,11,14,0.7) 100%), linear-gradient(to bottom, rgba(12,11,14,0.15), rgba(21,19,25,0.85))",
              }}
            />
            <figcaption className="absolute bottom-2 right-3 max-w-[70%] truncate text-right text-[10px] text-parchment/75">
              Plate:{" "}
              <a href={plateCredit.source} target="_blank" rel="noreferrer" className="underline decoration-parchment/40 underline-offset-2">
                {plateCredit.author || "Wikimedia Commons"}
              </a>
              {" · "}
              {plateCredit.license}
            </figcaption>
          </figure>
        )}
        <div className="p-5">
          <p className="text-[13px] font-semibold text-brass">Daily Challenge #{today}</p>
          {todays ? (
            <>
              <h2 className="font-display mt-1 text-2xl font-bold tabular-nums tracking-[-0.02em] text-parchment">
                {todays.split("").filter((c) => c === "1").length}/{todays.length} today
              </h2>
              {/* Shape as well as colour: a tick for right, a cross for wrong. */}
              <div
                role="img"
                aria-label={`${todays.split("").filter((c) => c === "1").length} of ${todays.length} correct: ${todays
                  .split("")
                  .map((c) => (c === "1" ? "right" : "wrong"))
                  .join(", ")}`}
                className="mt-2 flex gap-1"
              >
                {todays.split("").map((c, i) => (
                  <span key={i} className={`flex h-5 w-5 items-center justify-center rounded-sm text-obsidian ${c === "1" ? "bg-emerald" : "bg-terracotta"}`}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                      {c === "1" ? <path d="M2.5 6.2 5 8.5l4.5-5" /> : <path d="M3 3l6 6M9 3 3 9" />}
                    </svg>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm tabular-nums text-stone">Next challenge in {countdown}</p>
              <Button className="mt-4 w-full text-lg" onClick={share}>
                Share result
              </Button>
              {missedCount > 0 ? (
                <Button variant="secondary" className="mt-2.5 w-full" onClick={() => onPlay({ mode: "review", discipline: "All" })}>
                  Review {missedCount} mistake{missedCount > 1 ? "s" : ""}
                </Button>
              ) : (
                <Button variant="secondary" className="mt-2.5 w-full" onClick={() => onPlay({ mode: "classic", discipline: "All" })}>
                  Keep going: a Classic round
                </Button>
              )}
            </>
          ) : (
            <>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-[-0.02em] text-parchment">10 cards. Same for everyone.</h2>
              {streak > 0 ? (
                <p className="mt-1.5 flex items-start gap-1.5 text-sm text-brass-soft">
                  <FlameIcon size={18} className="mt-px shrink-0" />
                  <span>
                    Play before midnight to keep your {streak}-day streak. <span className="tabular-nums">{countdown}</span> left.
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-sm text-stone">
                  {firstDaily ? "Your first one takes about a minute." : "About a minute. Play today to start a streak."}
                </p>
              )}
              <Button className="mt-4 w-full text-lg" onClick={() => onPlay({ mode: "daily", discipline: "All", dailyNumber: today })}>
                Play today's challenge
              </Button>
            </>
          )}
        </div>
      </section>

      {/* MODES */}
      <h2 className="sr-only">Modes</h2>
      {/* One tap starts a mixed round; choosing a discipline is the secondary path below. */}
      <section aria-label="Modes" className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onPlay({ mode: "classic", discipline: "All" })}
          className="flex flex-col rounded-3xl border border-ash/60 bg-gallery p-4 text-left transition hover:bg-velvet active:scale-[0.98]"
        >
          <BookmarkIcon size={28} className="text-brass" />
          <h3 className="mt-2 font-semibold text-parchment">Classic</h3>
          <p className="text-[13px] leading-snug text-stone">10 cards, learn as you go</p>
          <p className="mt-auto pt-1 text-[12px] font-medium text-brass-soft">No time limit</p>
        </button>
        <button
          type="button"
          onClick={() => onPlay({ mode: "blitz", discipline: "All" })}
          className="flex flex-col rounded-3xl border border-ash/60 bg-gallery p-4 text-left transition hover:bg-velvet active:scale-[0.98]"
        >
          <HourglassIcon size={28} className="text-brass" />
          <h3 className="mt-2 font-semibold text-parchment">Blitz</h3>
          <p className="text-[13px] leading-snug text-stone">60 seconds, a miss costs 3s</p>
          <p className="mt-auto pt-1 text-[12px] font-medium text-brass-soft">
            {progress.blitzHigh ? (
              <>
                Best <span className="tabular-nums">{progress.blitzHigh}</span>
              </>
            ) : (
              "Beat the clock"
            )}
          </p>
        </button>
      </section>
      <div className="mt-1 flex justify-center">
        <button
          type="button"
          onClick={() => setPicker("classic")}
          className="flex min-h-12 items-center gap-1.5 px-3 text-[13px] font-medium text-stone hover:text-parchment"
        >
          <CompassIcon size={18} className="text-brass" />
          Or choose a discipline
        </button>
      </div>

      {cloudEnabled && (
        <button
          type="button"
          onClick={onArena}
          className="mt-3 flex w-full items-center gap-4 rounded-3xl border border-brass/40 bg-gallery p-4 text-left transition hover:bg-velvet active:scale-[0.99]"
        >
          {live ? <ThemeIcon theme={live.theme} size={28} className="shrink-0 text-brass" /> : <LaurelIcon size={28} className="shrink-0 text-brass" />}
          <div className="flex-1">
            <h3 className="font-semibold text-parchment">
              Arena{live && <span className="font-normal text-stone"> · {live.theme === "Mixed" ? "Mixed disciplines" : live.theme}</span>}
            </h3>
            <p className="text-[13px] text-stone">
              {live ? (
                <>
                  <span className="tabular-nums">{live.players}</span> player{live.players === 1 ? "" : "s"} · closes in <span className="tabular-nums">{formatLeft(liveLeft)}</span>
                </>
              ) : (
                "Blitz against other players, 10 minutes per arena"
              )}
            </p>
          </div>
          {live && <span className="rounded-full border border-brass/50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-brass-soft uppercase">Live</span>}
        </button>
      )}

      {/* Review appears once there is something to review, instead of sitting disabled on a first visit. */}
      {missedCount > 0 && (
        <button
          type="button"
          onClick={() => onPlay({ mode: "review", discipline: "All" })}
          className="mt-3 flex w-full items-center gap-4 rounded-3xl border border-ash/60 bg-gallery p-4 text-left transition hover:bg-velvet active:scale-[0.99]"
        >
          <RevisitIcon size={28} className="shrink-0 text-brass" />
          <div className="flex-1">
            <h3 className="font-semibold text-parchment">Review mistakes</h3>
            <p className="text-[13px] text-stone">
              <span className="tabular-nums">{missedCount}</span> card{missedCount > 1 ? "s" : ""} to revisit
            </p>
          </div>
        </button>
      )}

      <button
        type="button"
        onClick={() => (isPro ? onSubmitFact() : onPro())}
        className="mt-3 flex w-full items-center gap-4 rounded-3xl border border-ash/60 bg-gallery p-4 text-left transition hover:bg-velvet active:scale-[0.99]"
      >
        <QuillIcon size={28} className="shrink-0 text-brass" />
        <div className="flex-1">
          <h3 className="font-semibold text-parchment">
            Submit a fact{!isPro && <span className="font-normal text-brass"> · with Pro</span>}
          </h3>
          <p className="text-[13px] text-stone">Suggest a card for the developer to review</p>
        </div>
      </button>

      <section aria-labelledby="collection-heading" className="mt-6 rounded-3xl border border-ash/60 bg-gallery p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="collection-heading" className="font-display text-lg font-semibold tracking-[-0.02em] text-parchment">
            Your collection
          </h2>
          {seen > 0 && (
            <p className="text-[13px] text-stone">
              <span className="tabular-nums text-parchment">{seen}</span> of <span className="tabular-nums">{FACTS.length}</span> cards discovered
            </p>
          )}
        </div>
        {seen === 0 && <p className="mt-1 text-[13px] text-stone">Every card you answer joins your collection. {FACTS.length} cards across ten disciplines.</p>}
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {collection.map(({ d, total, found }) => {
            const accent = DISCIPLINE_META[d].accent;
            return (
              <li
                key={d}
                aria-label={`${d}: ${found} of ${total} discovered`}
                className="flex flex-col items-center rounded-xl border border-ash/40 bg-velvet/60 px-1 pb-2 pt-2.5"
              >
                <DisciplineIcon discipline={d} size={22} style={{ color: accent, opacity: found ? 1 : 0.5 }} />
                <span aria-hidden="true" className="mt-1.5 text-[12px] tabular-nums text-stone">
                  {found}/{total}
                </span>
                <span aria-hidden="true" className="mt-1.5 h-[2px] w-8 overflow-hidden bg-ash/50">
                  <span className="block h-full" style={{ width: `${Math.round((found / total) * 100)}%`, background: accent }} />
                </span>
              </li>
            );
          })}
        </ul>
        {cloud.email && (
          <button type="button" onClick={onAccount} className="mt-3 flex min-h-11 items-center gap-2 text-[13px] text-stone hover:text-parchment">
            <ArchiveIcon size={18} className="text-brass" />
            {cloud.status === "offline" ? "Will save when you're back online" : "Saved to your account"}
          </button>
        )}
      </section>

      {showCloudInvite && (
        <section aria-labelledby="cloud-heading" className="mt-4 rounded-3xl border border-brass/25 bg-gallery p-4">
          <div className="flex items-start gap-3">
            <ArchiveIcon size={28} className="shrink-0 text-brass" />
            <div>
              <h2 id="cloud-heading" className="font-semibold text-parchment">
                Keep your progress safe
              </h2>
              <p className="mt-0.5 text-[13px] leading-relaxed text-stone">Optional: a free account saves your streak and collection, so you can switch phones without starting over.</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2.5">
            <Button variant="secondary" className="flex-1 border-brass/50! bg-brass/10! text-brass-soft! hover:bg-brass/20!" onClick={onAccount}>
              Sign up
            </Button>
            <Button variant="ghost" className="text-stone" onClick={() => updateSettings({ cloudPromptDismissed: true })}>
              Not now
            </Button>
          </div>
        </section>
      )}

      <div className="mt-5 flex justify-center">
        <button type="button" onClick={onHowToPlay} className="min-h-11 px-3 text-[13px] font-medium text-stone underline decoration-ash underline-offset-4 hover:text-parchment">
          How to play
        </button>
      </div>

      <Sheet open={!!picker} onClose={() => setPicker(null)} title="Choose a discipline">
        <div role="radiogroup" aria-label="Mode" className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-ash/60 bg-obsidian p-1">
          {(
            [
              ["classic", "Classic", "10 cards"],
              ["blitz", "Blitz", "60 seconds"],
            ] as const
          ).map(([m, label, hint]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={picker === m}
              onClick={() => setPicker(m)}
              className={`min-h-12 rounded-lg text-sm font-semibold transition ${picker === m ? "bg-velvet text-parchment shadow-[inset_0_0_0_1px_rgba(212,175,55,0.45)]" : "text-stone hover:text-parchment"}`}
            >
              {label} <span className="font-normal text-stone">· {hint}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => pick("All")} className="col-span-2 flex items-center gap-2.5 rounded-2xl border border-brass/40 bg-brass/10 p-3.5 text-left font-semibold text-brass-soft hover:bg-brass/20">
            <CompassIcon size={22} className="shrink-0 text-brass" />
            Mixed: all disciplines
          </button>
          {DISCIPLINES.map((d) => {
            const st = progress.disciplines[d];
            const pct = st?.answered ? Math.round((st.correct / st.answered) * 100) : null;
            return (
              <button key={d} type="button" onClick={() => pick(d)} className="rounded-2xl border border-ash/60 bg-gallery p-3 text-left hover:bg-velvet">
                <div className="flex items-center gap-2 text-sm font-semibold text-parchment">
                  <DisciplineIcon discipline={d} size={20} className="shrink-0" style={{ color: DISCIPLINE_META[d].accent }} />
                  {d}
                </div>
                <div className="mt-0.5 text-xs text-stone">{pct === null ? "Not played yet" : `${pct}% correct`}</div>
              </button>
            );
          })}
        </div>
      </Sheet>
    </main>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnswerRecord, Discipline, Fact, Mode, RoundResult } from "../game/types";
import { FACTS, FACTS_BY_ID, IMAGE_CREDITS } from "../data";
import { blitzStream, buildDeck, reviewDeck } from "../game/deck";
import { dailyDeck } from "../game/daily";
import { xpForCorrect } from "../game/xp";
import { recordAnswer } from "../game/progress";
import { useStore } from "../store";
import { feedback } from "../platform/feedback";
import { SwipeCard } from "../components/SwipeCard";
import { Button, ImageCreditLine } from "../components/ui";
import { BackIcon, CheckIcon, CloseIcon, FlameIcon, ForwardIcon, HourglassIcon } from "../components/icons";

const BLITZ_SECONDS = 60;
const BLITZ_PENALTY = 3;

export interface PlayConfig {
  mode: Mode;
  discipline: Discipline | "All";
  dailyNumber?: number;
  /** Multiplayer arena: a Blitz run on the arena's fixed deck, timed against the server's start. */
  arena?: { id: number; theme: string; deck: string[]; elapsedMs: number; code?: string };
}

export function Play({ config, onFinish, onQuit }: { config: PlayConfig; onFinish: (r: RoundResult) => void; onQuit: () => void }) {
  const { progress, updateProgress } = useStore();
  const isBlitz = config.mode === "blitz";
  const arena = config.arena;

  // Build the round once, from the progress snapshot at the start.
  const [deck] = useState<Fact[]>(() =>
    config.mode === "daily"
      ? dailyDeck(FACTS, config.dailyNumber!)
      : config.mode === "review"
        ? reviewDeck(FACTS, progress)
        : config.mode === "classic"
          ? buildDeck(FACTS, progress, { discipline: config.discipline })
          : [],
  );
  // Arena timing: the run started `elapsedMs` before this screen opened (non-zero after a reload).
  const arenaStart = useRef(performance.now() - (arena?.elapsedMs ?? 0));
  const arenaLog = useRef<{ i: number; a: boolean; t: number }[]>([]);
  const wrongs = useRef(0);
  const next = useMemo(() => {
    if (!arena) return blitzStream(FACTS, config.discipline);
    // Arena: everyone plays the same order, and the card shown is always the deck position the server will score.
    return () => FACTS_BY_ID.get(arena.deck[Math.min(arenaLog.current.length, arena.deck.length - 1)])!;
  }, [arena, config.discipline]);

  const [index, setIndex] = useState(0);
  const [card, setCard] = useState<Fact>(() => (isBlitz ? next() : deck[0]));
  const [answer, setAnswer] = useState<null | { correct: boolean; xp: number }>(null);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(arena ? Math.max(0, BLITZ_SECONDS - Math.floor(arena.elapsedMs / 1000)) : BLITZ_SECONDS);
  const answers = useRef<AnswerRecord[]>([]);
  const best = useRef(0);
  const finished = useRef(false);

  const total = isBlitz ? 0 : deck.length;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const list = answers.current;
    onFinish({
      mode: config.mode,
      discipline: config.discipline,
      answers: list,
      bestStreak: best.current,
      xp: list.reduce((s, a) => s + a.xp, 0),
      dailyNumber: config.dailyNumber,
      arena: arena && { id: arena.id, theme: arena.theme, answers: arenaLog.current, code: arena.code },
    });
  }, [config, onFinish]);

  const advance = useCallback(() => {
    setAnswer(null);
    if (isBlitz) {
      if (arena && arenaLog.current.length >= arena.deck.length) return finish();
      setCard(next());
      return;
    }
    if (index + 1 >= deck.length) return finish();
    setIndex(index + 1);
    setCard(deck[index + 1]);
  }, [isBlitz, next, index, deck, finish]);

  const respond = useCallback(
    (saidFact: boolean) => {
      if (answer || finished.current) return;
      if (arena) {
        const t = Math.round(performance.now() - arenaStart.current);
        const prev = arenaLog.current.at(-1)?.t ?? 0;
        // The server ignores answers under 0.35 s apart, so a stray double tap is dropped here instead.
        if (t - prev < 360) return;
        arenaLog.current = [...arenaLog.current, { i: arenaLog.current.length, a: saidFact, t }];
      }
      const correct = saidFact === card.isFact;
      const newStreak = correct ? streak + 1 : 0;
      const xp = correct ? xpForCorrect(card.difficulty, newStreak, config.mode) : 0;
      best.current = Math.max(best.current, newStreak);
      answers.current = [...answers.current, { factId: card.id, correct, xp }];
      setStreak(newStreak);
      setAnswer({ correct, xp });
      updateProgress((p) => recordAnswer(p, card, correct, xp, newStreak));
      feedback(correct ? (newStreak >= 3 && newStreak % 5 === 0 ? "streak" : "correct") : "wrong");
      if (isBlitz && !correct) {
        wrongs.current += 1;
        setTimeLeft((t) => Math.max(0, t - BLITZ_PENALTY));
      }
    },
    [answer, card, streak, config.mode, isBlitz, updateProgress],
  );

  // On short screens the explanation lands below the fold: bring it into view.
  const explainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!answer || isBlitz) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    explainRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [answer, isBlitz]);

  // Blitz: auto-advance quickly after each answer.
  useEffect(() => {
    if (!isBlitz || !answer) return;
    const t = setTimeout(advance, answer.correct ? 450 : 900);
    return () => clearTimeout(t);
  }, [isBlitz, answer, advance]);

  // Blitz clock. Arena runs follow real elapsed time (as the server does), so they survive a slow device or a reload.
  useEffect(() => {
    if (!isBlitz) return;
    if (arena) {
      const id = setInterval(() => {
        const left = BLITZ_SECONDS * 1000 - (performance.now() - arenaStart.current) - BLITZ_PENALTY * 1000 * wrongs.current;
        setTimeLeft(Math.max(0, Math.ceil(left / 1000)));
      }, 200);
      return () => clearInterval(id);
    }
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [isBlitz, arena]);
  useEffect(() => {
    if (!isBlitz) return;
    if (timeLeft === 0) finish();
    else if (timeLeft <= 5) feedback("tick");
  }, [isBlitz, timeLeft, finish]);

  // Keyboard: ←/F = Fiction, →/T = Fact, Enter/Space = next.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!answer) {
        if (k === "arrowright" || k === "t") respond(true);
        if (k === "arrowleft" || k === "f") respond(false);
      } else if (!isBlitz && (k === "enter" || k === " ")) {
        e.preventDefault();
        advance();
      } else if (k === "escape") (arena ? finish : onQuit)();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, respond, advance, isBlitz, onQuit, arena, finish]);

  if (!card) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="font-serif text-xl text-parchment">No cards to review right now.</p>
        <p className="text-stone">Every mistake has been put right.</p>
        <Button onClick={onQuit}>Back</Button>
      </div>
    );
  }

  const title =
    config.mode === "daily"
      ? `Daily #${config.dailyNumber}`
      : config.mode === "review"
        ? "Review"
        : arena
          ? `${arena.code ? `Room ${arena.code}` : "Arena"} · ${arena.theme}`
          : isBlitz
            ? "Blitz"
            : config.discipline === "All"
              ? "Mixed"
              : config.discipline;
  const urgent = isBlitz && timeLeft <= 10;
  const progressPct = isBlitz ? (timeLeft / BLITZ_SECONDS) * 100 : ((index + (answer ? 1 : 0)) / total) * 100;

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <button
          type="button"
          aria-label={arena ? "End run and submit" : "Quit round"}
          onClick={arena ? finish : onQuit}
          className="-ml-1 grid size-12 shrink-0 place-items-center rounded-xl text-stone hover:bg-velvet hover:text-parchment"
        >
          <CloseIcon size={22} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[13px] font-semibold">
            <span className="truncate text-parchment">{title}</span>
            {isBlitz ? (
              <span className={`flex items-center gap-1 tabular-nums ${urgent ? "text-parchment" : "text-brass"}`} aria-label={`${timeLeft} seconds left`}>
                <HourglassIcon size={15} className={urgent ? "text-terracotta" : ""} />
                {timeLeft}s
              </span>
            ) : (
              <span className="text-stone tabular-nums">
                {index + 1} / {total}
              </span>
            )}
          </div>
          <div className="h-1 overflow-hidden rounded-sm bg-ash/50">
            <div className={`h-full transition-[width] duration-300 ${urgent ? "bg-terracotta" : "bg-brass"}`} style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div
          className={`flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums ${
            streak >= 3 ? "border-brass/50 text-brass" : "border-ash/60 text-stone"
          }`}
          aria-label={`Streak ${streak}`}
        >
          <FlameIcon size={16} />
          {streak}
        </div>
      </header>

      <main className="flex-1 px-4 pt-2">
        <SwipeCard
          fact={card}
          locked={!!answer}
          verdict={answer ? answer.correct : null}
          onAnswer={respond}
          badge={isBlitz ? `${answers.current.filter((a) => a.correct).length} correct` : undefined}
        />

        {answer && !isBlitz && (
          <section
            ref={explainRef}
            className={`animate-pop mt-4 mb-2 scroll-mb-40 rounded-2xl border bg-gallery p-4 ${answer.correct ? "border-emerald/70" : "border-terracotta/70"}`}
            aria-live="polite"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-semibold text-parchment">
                {answer.correct ? <CheckIcon size={20} className="text-emerald" /> : <CloseIcon size={20} className="text-terracotta" />}
                {answer.correct ? (streak >= 2 ? `Correct · ${streak} in a row` : "Correct") : `Not quite. It's ${card.isFact ? "a Fact" : "Fiction"}.`}
              </p>
              {answer.xp > 0 && <span className="rounded-lg border border-brass/40 px-2 py-0.5 text-[13px] font-semibold text-brass tabular-nums">+{answer.xp} XP</span>}
            </div>
            <p className="leading-relaxed text-parchment/85">{card.explanation}</p>
            {card.image && IMAGE_CREDITS[card.image] && <ImageCreditLine credit={IMAGE_CREDITS[card.image]} />}
          </section>
        )}
        {answer && isBlitz && (
          <p className="animate-pop mt-3 flex items-center justify-center gap-2 text-lg font-semibold text-parchment" aria-live="polite">
            {answer.correct ? <CheckIcon size={20} className="text-emerald" /> : <CloseIcon size={20} className="text-terracotta" />}
            {answer.correct ? <span className="tabular-nums">+{answer.xp} XP</span> : <span>{card.isFact ? "Fact" : "Fiction"} · −{BLITZ_PENALTY}s</span>}
          </p>
        )}
      </main>

      <footer className="sticky bottom-0 border-t border-ash/60 bg-obsidian/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {answer && !isBlitz ? (
          <Button className="flex w-full items-center justify-center gap-1.5 text-lg" onClick={advance}>
            {index + 1 >= total ? "See results" : "Next card"}
            <ForwardIcon size={20} />
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="fiction" className="flex items-center justify-center gap-1.5 text-lg" disabled={!!answer} onClick={() => respond(false)}>
              <BackIcon size={20} />
              Fiction
            </Button>
            <Button variant="fact" className="flex items-center justify-center gap-1.5 text-lg" disabled={!!answer} onClick={() => respond(true)}>
              Fact
              <ForwardIcon size={20} />
            </Button>
          </div>
        )}
        <p className="mt-2 text-center text-xs text-stone">Swipe the card right for Fact, left for Fiction</p>
      </footer>
    </div>
  );
}

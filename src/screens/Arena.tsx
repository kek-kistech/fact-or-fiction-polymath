import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DISCIPLINES, type Discipline, type RoundResult } from "../game/types";
import { useStore } from "../store";
import { SITE_URL } from "../platform/config";
import { OFFLINE } from "../platform/account";
import { shareResult } from "../platform/share";
import {
  arena,
  arenaError,
  formatLeft,
  normalizeRoomCode,
  ordinal,
  ROOM_LENGTHS,
  roomLink,
  timeLeft,
  type ArenaTheme,
  type RoomInfo,
  type Standings,
  type SubmitResult,
} from "../platform/arena";
import { BackIcon, CompassIcon, DisciplineIcon, LaurelIcon, RuleOrnament } from "../components/icons";
import type { PlayConfig } from "./Play";

/* Buttons for the arena screens, on the DESIGN.md tokens. */
const PRIMARY = "min-h-12 rounded-2xl bg-brass px-5 font-semibold text-obsidian transition hover:bg-brass-soft active:scale-[0.98] disabled:opacity-40";
const SECONDARY =
  "min-h-12 rounded-2xl border border-ash/70 bg-obsidian/80 px-5 font-semibold text-parchment transition hover:bg-velvet active:scale-[0.98] disabled:opacity-40";

export function ThemeIcon({ theme, size = 24, className = "" }: { theme: ArenaTheme; size?: number; className?: string }) {
  return theme === "Mixed" ? (
    <CompassIcon size={size} className={className} />
  ) : (
    <DisciplineIcon discipline={theme as Discipline} size={size} className={className} />
  );
}

/** Re-render every `ms` while `on`, for countdowns. */
function useTick(on: boolean, ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [on, ms]);
}

/** Calls `fn` now and every `ms` while `on`; stops when the page is hidden. */
function usePoll(fn: () => void, ms: number, on: boolean) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => document.visibilityState === "visible" && ref.current(), ms);
    return () => clearInterval(id);
  }, [ms, on]);
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="flex items-center gap-2 pt-[max(env(safe-area-inset-top),1rem)]">
      <button type="button" aria-label="Back" onClick={onBack} className="-ml-3 grid size-12 place-items-center rounded-full text-stone hover:text-parchment">
        <BackIcon size={24} />
      </button>
      <h1 className="font-serif text-2xl font-semibold text-parchment">{title}</h1>
    </header>
  );
}

/** The arena hall: a fixed backdrop behind the lobby and results. The two philosophers (Fact in green, Fiction in red) stay visible at the foot. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 mx-auto max-w-xl overflow-hidden">
      <img src={`${import.meta.env.BASE_URL}arena-hall.webp`} alt="" className="size-full object-cover object-bottom" decoding="async" />
      <div className="absolute inset-0 bg-linear-to-b from-obsidian/85 via-obsidian/45 to-obsidian/10" />
    </div>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-ash/60 bg-gallery/90 p-5 ${className}`}>{children}</section>;
}

function formatTime(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/* ---------------------------------------------------------------- Lobby */

interface LobbyProps {
  /** A private room's code; without it, the lobby is for the public arena. */
  code?: string;
  onStart: (c: PlayConfig) => void;
  onBack: () => void;
  onAccount: () => void;
  onOpenRoom: (code: string) => void;
  toast: (m: string) => void;
}

type LobbyInfo = { id: number; theme: ArenaTheme; now: string; closes_at: string; played: boolean; room?: RoomInfo; fetchedAt: number };

export function ArenaLobby({ code, onStart, onBack, onAccount, onOpenRoom, toast }: LobbyProps) {
  const { cloud } = useStore();
  const [profile, setProfile] = useState<{ name: string } | null | undefined>(undefined);
  const [renaming, setRenaming] = useState(false);
  const [info, setInfo] = useState<LobbyInfo | null>(null);
  const [standings, setStandings] = useState<Standings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const p = await arena.myProfile();
      setProfile(p);
      if (!p) return;
      if (code) {
        const r = await arena.joinRoom(code);
        setInfo({ ...r, room: r, fetchedAt: Date.now() });
        setStandings(await arena.standings(r.id));
      } else {
        const j = await arena.join();
        setInfo({ ...j, fetchedAt: Date.now() });
        setStandings(await arena.standings(j.id));
      }
    } catch (e) {
      setError(arenaError(e));
    }
  }, [code]);

  useEffect(() => {
    setInfo(null);
    setStandings(null);
    if (cloud.email) void load();
  }, [cloud.email, load]);

  const left = info ? timeLeft(info.closes_at, info.now, info.fetchedAt) : 0;
  const final = !!standings?.arena.final;
  const refreshStandings = () => info && void arena.standings(info.id).then(setStandings, () => {});
  usePoll(refreshStandings, 5000, !!info && !final);
  useTick(!!info && left > 0);

  // When the public arena closes while the player waits, move them to the next one. A room stays put and shows its results.
  useEffect(() => {
    if (!code && info && left <= 0) void load();
  }, [code, info, left, load]);

  const start = async () => {
    if (!info) return;
    setBusy(true);
    try {
      const run = await arena.start(info.id);
      onStart({
        mode: "blitz",
        discipline: info.theme === "Mixed" ? "All" : info.theme,
        arena: { id: info.id, theme: info.theme, deck: run.deck, elapsedMs: run.elapsed_ms, code },
      });
    } catch (e) {
      toast(arenaError(e));
      void load();
    } finally {
      setBusy(false);
    }
  };

  const invite = async () => {
    if (!info?.room) return;
    const { room } = info;
    const text = `Join my Fact or Fiction room (${themeLabel(room.theme)}). Code ${room.code}, open for ${formatLeft(left)}.\n${roomLink(SITE_URL, room.code)}`;
    const r = await shareResult(text);
    if (r === "copied") toast("Invite link copied");
    else if (r === "failed") toast("Couldn't share right now");
  };

  const title = code ? `Room ${code}` : "Arena";
  let body: ReactNode;
  if (!cloud.email) {
    body = (
      <Panel className="mt-6 text-center">
        <LaurelIcon size={40} className="mx-auto text-brass" />
        <h2 className="mt-3 font-serif text-xl font-semibold text-parchment">{code ? "You've been invited to a room" : "Compete with other players"}</h2>
        <p className="mt-2 text-[15px] text-stone">
          {code
            ? "Everyone in the room gets the same cards. The most correct answers wins, and the fastest breaks a tie."
            : "Arenas are open for 10 minutes. Everyone gets the same cards. The most correct answers wins, and the fastest breaks a tie."}
        </p>
        <p className="mt-2 text-[15px] text-stone">You need an account so your score can go on the leaderboard.</p>
        <button type="button" className={`${PRIMARY} mt-5 w-full`} onClick={onAccount}>
          Sign in or create an account
        </button>
      </Panel>
    );
  } else if (error && (profile === undefined || !info)) {
    body = <ErrorPanel message={error} onRetry={load} />;
  } else if (profile === undefined) {
    body = <p className="mt-10 text-center text-stone">{code ? "Opening the room…" : "Finding an arena…"}</p>;
  } else if (!profile || renaming) {
    body = (
      <NamePicker
        current={profile?.name}
        onCancel={profile ? () => setRenaming(false) : undefined}
        onSaved={(name) => {
          setProfile({ name });
          setRenaming(false);
          toast(`You'll appear as ${name}`);
          void load();
        }}
      />
    );
  } else if (!info) {
    body = <p className="mt-10 text-center text-stone">{code ? "Opening the room…" : "Finding an arena…"}</p>;
  } else {
    const closed = left <= 0;
    body = (
      <>
        <Panel className="mt-5">
          <div className="flex items-start gap-4">
            <ThemeIcon theme={info.theme} size={40} className="shrink-0 text-brass" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold tracking-[0.14em] text-stone uppercase">
                {info.room ? (info.room.is_host ? "Your room" : `Hosted by ${info.room.host}`) : `Arena ${info.id}`}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-parchment">{themeLabel(info.theme)}</h2>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-velvet py-3">
              <dt className="text-xs text-stone">{closed ? "Room" : "Closes in"}</dt>
              <dd className="font-serif text-xl font-semibold text-parchment tabular-nums">{closed ? "Closed" : formatLeft(left)}</dd>
            </div>
            <div className="rounded-2xl bg-velvet py-3">
              <dt className="text-xs text-stone">Players</dt>
              <dd className="font-serif text-xl font-semibold text-parchment tabular-nums">{standings?.players ?? "–"}</dd>
            </div>
          </dl>
          {info.room && !closed && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brass/40 px-4 py-2">
              <div className="flex-1">
                <p className="text-xs text-stone">Room code</p>
                <p className="font-serif text-2xl font-semibold tracking-[0.2em] text-brass-soft">{info.room.code}</p>
              </div>
              <button type="button" className={`${SECONDARY} shrink-0 px-4 whitespace-nowrap`} onClick={invite}>
                Invite friends
              </button>
            </div>
          )}
          {closed ? (
            <p className="mt-4 text-[15px] text-stone">
              {final ? "This room has closed. Here are the final standings." : "This room has closed. The last runs are coming in."}
            </p>
          ) : info.played ? (
            <p className="mt-4 text-[15px] text-stone">
              {info.room ? "Your run is in. Standings update as your friends play." : "Your run is in. The next arena opens when this one closes."}
            </p>
          ) : (
            <>
              <ul className="mt-4 space-y-1.5 text-[15px] text-stone">
                <li>60 seconds, one run. Everyone gets the same cards.</li>
                <li>A wrong answer costs 3 seconds.</li>
                <li>Most correct wins. The fastest breaks a tie.</li>
              </ul>
              <button type="button" className={`${PRIMARY} mt-5 w-full text-lg`} disabled={busy} onClick={start}>
                {busy ? "Starting…" : "Start my run"}
              </button>
            </>
          )}
        </Panel>
        <p className="mt-3 text-center text-[13px] text-stone">
          Playing as <span className="text-parchment">{profile.name}</span> ·{" "}
          <button type="button" className="min-h-12 px-1 text-brass-soft underline-offset-4 hover:underline" onClick={() => setRenaming(true)}>
            Change name
          </button>
        </p>
        {standings && standings.rows.length > 0 && <StandingsList standings={standings} toast={toast} onReported={refreshStandings} />}
        {!code && <PrivateRooms onOpenRoom={onOpenRoom} toast={toast} />}
      </>
    );
  }

  return (
    <main className="relative isolate flex-1 px-5 pb-10">
      <Backdrop />
      <div className="relative z-10">
        <Header title={title} onBack={onBack} />
        {body}
      </div>
    </main>
  );
}

function themeLabel(theme: ArenaTheme | string): string {
  return theme === "Mixed" ? "Mixed subjects" : theme;
}

/* ---------------------------------------------------------------- Private rooms */

function PrivateRooms({ onOpenRoom, toast }: { onOpenRoom: (code: string) => void; toast: (m: string) => void }) {
  const [creating, setCreating] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [rooms, setRooms] = useState<(RoomInfo & { fetchedAt: number })[]>([]);
  // Hidden until the server has rooms (supabase/rooms.sql), so the app works before that file is run.
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    void arena.myRooms().then(
      (r) => setRooms((r ?? []).map((x) => ({ ...x, fetchedAt: Date.now() }))),
      (e) => {
        if (/schema cache|my_rooms/i.test(e instanceof Error ? e.message : "")) setAvailable(false);
      }
    );
  }, []);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    try {
      const r = await arena.joinRoom(joinCode);
      onOpenRoom(r.code);
    } catch (err) {
      setJoinError(arenaError(err));
    }
  };

  if (!available) return null;
  return (
    <section aria-labelledby="rooms-title" className="mt-8">
      <h2 id="rooms-title" className="font-serif text-lg font-semibold text-parchment">
        Private rooms
      </h2>
      <p className="mt-1 text-[15px] text-stone">Play the same cards with friends. Create a room and share its code, or join one.</p>

      {creating ? (
        <CreateRoom
          onCancel={() => setCreating(false)}
          onCreated={(r) => {
            toast(`Room ${r.code} is open`);
            onOpenRoom(r.code);
          }}
        />
      ) : (
        <button type="button" className={`${PRIMARY} mt-4 w-full`} onClick={() => setCreating(true)}>
          Create a room
        </button>
      )}

      <form onSubmit={join} className="mt-4">
        <label htmlFor="room-code" className="block text-sm font-medium text-parchment">
          Join with a code
        </label>
        <div className="mt-1.5 flex gap-3">
          <input
            id="room-code"
            value={joinCode}
            onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            aria-invalid={!!joinError}
            aria-describedby={joinError ? "room-code-error" : undefined}
            placeholder="KX7Q2M"
            className="min-h-12 w-full min-w-0 flex-1 rounded-2xl border border-ash bg-obsidian px-4 font-serif text-lg tracking-[0.2em] text-parchment uppercase placeholder:tracking-[0.2em] placeholder:text-ash focus:border-brass"
          />
          <button type="submit" className={SECONDARY} disabled={joinCode.length !== 6}>
            Join
          </button>
        </div>
        {joinError && (
          <p id="room-code-error" role="alert" className="mt-2 text-sm text-terracotta">
            {joinError}
          </p>
        )}
      </form>

      {rooms.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-parchment">Your rooms</h3>
          <ul className="mt-2 divide-y divide-ash/40 overflow-hidden rounded-3xl border border-ash/60 bg-gallery/90">
            {rooms.map((r) => {
              const left = timeLeft(r.closes_at, r.now, r.fetchedAt);
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onOpenRoom(r.code)}
                    className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-velvet"
                  >
                    <ThemeIcon theme={r.theme} size={22} className="shrink-0 text-brass" />
                    <span className="flex-1">
                      <span className="block font-serif tracking-[0.15em] text-parchment">{r.code}</span>
                      <span className="block text-xs text-stone">
                        {themeLabel(r.theme)} · <span className="tabular-nums">{r.players}</span> played{r.is_host ? " · yours" : ""}
                      </span>
                    </span>
                    <span className={`text-xs tabular-nums ${left > 0 ? "text-brass-soft" : "text-stone"}`}>{left > 0 ? formatLeft(left) : "Closed"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

const THEMES: ArenaTheme[] = ["Mixed", ...DISCIPLINES];

function CreateRoom({ onCreated, onCancel }: { onCreated: (r: RoomInfo) => void; onCancel: () => void }) {
  const [theme, setTheme] = useState<ArenaTheme>("Mixed");
  const [minutes, setMinutes] = useState<number>(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      onCreated(await arena.createRoom(theme, minutes));
    } catch (e) {
      setError(arenaError(e));
      setBusy(false);
    }
  };

  const chip = (on: boolean) =>
    `min-h-11 rounded-2xl border px-3 text-sm font-medium transition ${
      on ? "border-brass bg-brass/15 text-parchment" : "border-ash/60 bg-obsidian/60 text-stone hover:text-parchment"
    }`;

  return (
    <Panel className="mt-4">
      <fieldset>
        <legend className="text-sm font-semibold text-parchment">Subject</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button key={t} type="button" aria-pressed={theme === t} className={`${chip(theme === t)} flex items-center gap-1.5`} onClick={() => setTheme(t)}>
              <ThemeIcon theme={t} size={16} className={theme === t ? "text-brass" : ""} />
              {t === "Mixed" ? "Mixed" : t}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-parchment">Open for</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {ROOM_LENGTHS.map((l) => (
            <button
              key={l.minutes}
              type="button"
              aria-pressed={minutes === l.minutes}
              className={chip(minutes === l.minutes)}
              onClick={() => setMinutes(l.minutes)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="mt-3 text-sm text-terracotta">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-3">
        <button type="button" className={`${SECONDARY} flex-1`} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={`${PRIMARY} flex-1`} disabled={busy} onClick={create}>
          {busy ? "Creating…" : "Create room"}
        </button>
      </div>
    </Panel>
  );
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Panel className="mt-6 text-center">
      <p className="text-parchment">{message}</p>
      <button type="button" className={`${SECONDARY} mt-4`} onClick={onRetry}>
        Try again
      </button>
    </Panel>
  );
}

function NamePicker({ current, onSaved, onCancel }: { current?: string; onSaved: (name: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState(current ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const p = await arena.setName(name.trim());
      onSaved(p.name);
    } catch (err) {
      setError(arenaError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="mt-6">
      <form onSubmit={save}>
        <h2 className="font-serif text-xl font-semibold text-parchment">{current ? "Change your name" : "Choose your arena name"}</h2>
        <p className="mt-1 text-[15px] text-stone">Other players see this on the leaderboard. You can change it once a week.</p>
        <label htmlFor="arena-name" className="mt-4 block text-sm font-medium text-parchment">
          Name
        </label>
        <input
          id="arena-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          autoComplete="nickname"
          autoCapitalize="words"
          aria-invalid={!!error}
          aria-describedby={error ? "arena-name-error" : "arena-name-hint"}
          className="mt-1.5 min-h-12 w-full rounded-2xl border border-ash bg-obsidian px-4 text-parchment placeholder:text-ash focus:border-brass"
          placeholder="e.g. Ada_L"
        />
        {error ? (
          <p id="arena-name-error" role="alert" className="mt-2 text-sm text-terracotta">
            {error}
          </p>
        ) : (
          <p id="arena-name-hint" className="mt-2 text-sm text-stone">
            3–20 letters, numbers, spaces, - or _.
          </p>
        )}
        <div className="mt-5 flex gap-3">
          {onCancel && (
            <button type="button" className={`${SECONDARY} flex-1`} onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className={`${PRIMARY} flex-1`} disabled={busy || name.trim().length < 3}>
            {busy ? "Saving…" : "Save name"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

/* ---------------------------------------------------------------- Standings */

function StandingsList({ standings, toast, onReported }: { standings: Standings; toast: (m: string) => void; onReported: () => void }) {
  const [reporting, setReporting] = useState<string | null>(null);
  const report = async (ref: string) => {
    try {
      await arena.report(ref);
      toast("Name reported. Thank you.");
      onReported();
    } catch (e) {
      toast(arenaError(e));
    } finally {
      setReporting(null);
    }
  };

  return (
    <section aria-labelledby="standings-title" className="mt-6">
      <div className="flex items-baseline justify-between">
        <h2 id="standings-title" className="font-serif text-lg font-semibold text-parchment">
          {standings.arena.final ? "Final standings" : "Standings"}
        </h2>
        {!standings.arena.final && <span className="text-xs text-stone">Updates live</span>}
      </div>
      <ol className="mt-2 divide-y divide-ash/40 overflow-hidden rounded-3xl border border-ash/60 bg-gallery/90">
        {standings.rows.map((r) => (
          <li key={r.ref} className={`px-4 py-2.5 ${r.me ? "bg-velvet" : ""}`}>
            <div className="flex min-h-9 items-center gap-3">
              <span className={`w-8 shrink-0 font-serif text-lg font-semibold tabular-nums ${r.rank <= 3 ? "text-brass" : "text-stone"}`}>{r.rank}</span>
              <span className="min-w-0 flex-1 truncate text-parchment">
                {r.name}
                {r.me && <span className="ml-1.5 text-xs text-brass-soft">you</span>}
              </span>
              <span className="text-right text-sm tabular-nums">
                <span className="font-semibold text-parchment">{r.correct}</span>
                <span className="text-stone"> · {formatTime(r.finish_ms)}</span>
              </span>
              {!r.me && (
                <button
                  type="button"
                  aria-label={`Report the name ${r.name}`}
                  onClick={() => setReporting(reporting === r.ref ? null : r.ref)}
                  className="-mr-2 grid size-10 place-items-center rounded-full text-ash hover:text-stone"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={18}
                    height={18}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
                  </svg>
                </button>
              )}
            </div>
            {reporting === r.ref && (
              <div className="mt-2 flex items-center gap-2 pb-1 text-sm">
                <span className="flex-1 text-stone">Report this name as offensive?</span>
                <button type="button" className="min-h-10 rounded-xl px-3 text-stone hover:text-parchment" onClick={() => setReporting(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="min-h-10 rounded-xl border border-terracotta/60 px-3 font-semibold text-terracotta"
                  onClick={() => report(r.ref)}
                >
                  Report
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {standings.players > standings.rows.length && (
        <p className="mt-2 text-center text-xs text-stone">
          Showing {standings.rows.length} of <span className="tabular-nums">{standings.players}</span> players
        </p>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Results */

interface ResultsProps {
  result: RoundResult;
  onNext: () => void;
  onHome: () => void;
  onFinal: () => void;
  toast: (m: string) => void;
}

export function ArenaResults({ result, onNext, onHome, onFinal, toast }: ResultsProps) {
  const run = result.arena!;
  const [submitted, setSubmitted] = useState<SubmitResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [standings, setStandings] = useState<(Standings & { fetchedAt: number }) | null>(null);
  const sentRef = useRef(false);

  const fetchStandings = useCallback(() => {
    void arena.standings(run.id).then(
      (s) => setStandings({ ...s, fetchedAt: Date.now() }),
      () => {}
    );
  }, [run.id]);

  const submit = useCallback(async () => {
    setSubmitError(null);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        setSubmitted(await arena.submit(run.id, run.answers));
        fetchStandings();
        return;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "";
        if (msg === "already_submitted") {
          fetchStandings();
          return;
        }
        // Retry network trouble; server refusals are final.
        if (msg !== OFFLINE || attempt === 2) {
          setSubmitError(arenaError(e));
          return;
        }
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
  }, [run, fetchStandings]);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;
    void submit();
  }, [submit]);

  const final = !!standings?.arena.final;
  usePoll(fetchStandings, 5000, !!standings && !final);
  useTick(!!standings && !final);

  const finalRef = useRef(false);
  useEffect(() => {
    if (final && !finalRef.current) {
      finalRef.current = true;
      onFinal();
    }
  }, [final, onFinal]);

  const mine = standings?.rows.find((r) => r.me);
  const rank = mine?.rank ?? submitted?.rank;
  const players = standings?.players ?? submitted?.players;
  const correct = mine?.correct ?? submitted?.correct ?? 0;
  const closesIn = standings ? timeLeft(standings.arena.closes_at, standings.now, standings.fetchedAt) : 0;

  const share = async () => {
    const place = rank && players ? `${ordinal(rank)} of ${players} · ${correct} correct` : `${correct} correct`;
    const text = run.code
      ? [
          `Fact or Fiction: Polymath · Room ${run.code} (${themeLabel(run.theme)})`,
          place,
          final ? SITE_URL : `Can you beat it? ${roomLink(SITE_URL, run.code)}`,
        ].join("\n")
      : [`Fact or Fiction: Polymath · Arena ${run.id} (${themeLabel(run.theme)})`, place, SITE_URL].join("\n");
    const r = await shareResult(text);
    if (r === "copied") toast("Result copied");
    else if (r === "failed") toast("Couldn't share right now");
  };

  return (
    <main className="relative isolate flex-1 px-5 pb-10">
      <Backdrop />
      <div className="relative z-10">
        <Header title={run.code ? `Room ${run.code}` : `Arena ${run.id}`} onBack={onHome} />
        <Panel className="mt-5 text-center">
          <ThemeIcon theme={run.theme as ArenaTheme} size={36} className="mx-auto text-brass" />
          <p className="mt-2 text-xs font-semibold tracking-[0.14em] text-stone uppercase">{run.theme === "Mixed" ? "Mixed subjects" : run.theme}</p>
          {submitError ? (
            <>
              <p className="mt-3 text-parchment">{submitError}</p>
              <button type="button" className={`${SECONDARY} mt-4`} onClick={submit}>
                Try again
              </button>
            </>
          ) : rank && players ? (
            <>
              <p className="mt-3 font-serif text-5xl font-semibold text-parchment tabular-nums" aria-live="polite">
                {ordinal(rank)}
              </p>
              <p className="mt-1 text-stone">
                of <span className="tabular-nums">{players}</span> player
                {players === 1 ? "" : "s"}
                {final ? "" : " so far"}
              </p>
              <RuleOrnament width={56} className="mx-auto mt-4 text-brass/70" />
              <p className="mt-3 text-parchment">
                <span className="font-semibold tabular-nums">{correct}</span> correct
                {mine && (
                  <span className="text-stone">
                    {" "}
                    · {mine.wrong} wrong · {formatTime(mine.finish_ms)}
                  </span>
                )}
              </p>
              <p className="mt-2 text-sm text-stone">
                {final
                  ? rank <= 3 && players >= 2 && !run.code
                    ? "A podium finish. Your bonus XP has been added."
                    : "Final result."
                  : run.code
                  ? `The room is open for ${formatLeft(closesIn)} more. Invite friends to beat your score.`
                  : `Final in ${formatLeft(closesIn + 75_000)}. Other players can still finish.`}
              </p>
            </>
          ) : (
            <p className="mt-4 text-stone" aria-live="polite">
              Sending your run…
            </p>
          )}
        </Panel>

        {standings && standings.rows.length > 0 && <StandingsList standings={standings} toast={toast} onReported={fetchStandings} />}

        <div className="mt-6 grid gap-3">
          <button type="button" className={PRIMARY} onClick={onNext}>
            {run.code ? "Back to the room" : "Next arena"}
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className={SECONDARY} onClick={share} disabled={!rank}>
              Share
            </button>
            <button type="button" className={SECONDARY} onClick={onHome}>
              Home
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

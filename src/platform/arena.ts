import { rpc } from "./account";
import type { Discipline } from "../game/types";

/** Multiplayer Blitz arenas (server side: supabase/multiplayer.sql). */

export type ArenaTheme = "Mixed" | Discipline;

export interface ArenaSummary {
  id: number;
  theme: ArenaTheme;
  opens_at: string;
  closes_at: string;
}

export interface LobbyInfo {
  now: string;
  arena: (ArenaSummary & { players: number; leader: { name: string; correct: number } | null }) | null;
}

export interface JoinInfo extends ArenaSummary {
  now: string;
  played: boolean;
}

export interface StandingRow {
  rank: number;
  name: string;
  correct: number;
  wrong: number;
  finish_ms: number;
  me: boolean;
  ref: string;
}

export interface Standings {
  now: string;
  arena: ArenaSummary & { final: boolean };
  players: number;
  rows: StandingRow[];
}

export interface ArenaAnswer {
  /** Position in the arena deck. */
  i: number;
  /** true = Fact. */
  a: boolean;
  /** Milliseconds since the run started. */
  t: number;
}

export interface SubmitResult {
  correct: number;
  wrong: number;
  finish_ms: number;
  rank: number;
  players: number;
}

export interface Reward {
  arena: number;
  theme: ArenaTheme;
  rank: number;
  xp: number;
}

/** A private room: an arena with a code, a host and its own length. */
export interface RoomInfo extends ArenaSummary {
  now: string;
  code: string;
  host: string;
  is_host: boolean;
  players: number;
  played: boolean;
}

export const ROOM_LENGTHS = [
  { minutes: 10, label: "10 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 1440, label: "1 day" },
] as const;

/** Room codes: 6 letters and digits, without look-alikes (0/O, 1/I/L). */
export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

export function roomLink(siteUrl: string, code: string): string {
  return `${siteUrl.replace(/\/?$/, "/")}?room=${code}`;
}

export const arena = {
  lobby: () => rpc<LobbyInfo>("arena_lobby", {}, { anonymous: true }),
  join: () => rpc<JoinInfo>("arena_join"),
  start: (id: number) => rpc<{ deck: string[]; elapsed_ms: number }>("arena_start", { p_arena: id }),
  submit: (id: number, answers: ArenaAnswer[]) => rpc<SubmitResult>("arena_submit", { p_arena: id, p_answers: answers }),
  standings: (id: number) => rpc<Standings>("arena_standings", { p_arena: id }),
  claimRewards: () => rpc<Reward[]>("arena_claim_rewards"),
  myProfile: () => rpc<{ name: string; can_change_at: string } | null>("my_profile"),
  setName: (name: string) => rpc<{ name: string; can_change_at: string }>("set_display_name", { p_name: name }),
  report: (ref: string) => rpc<null>("report_name", { p_user: ref }),
  createRoom: (theme: ArenaTheme, minutes: number) => rpc<RoomInfo>("room_create", { p_theme: theme, p_minutes: minutes }),
  joinRoom: (code: string) => rpc<RoomInfo>("room_join", { p_code: code }),
  myRooms: () => rpc<RoomInfo[]>("my_rooms"),
};

const MESSAGES: Record<string, string> = {
  not_signed_in: "Sign in to play in the arena.",
  name_required: "Choose a name for the leaderboard first.",
  name_invalid: "Use 3–20 letters, numbers, spaces, - or _.",
  name_not_allowed: "That name isn't allowed. Please choose another.",
  name_taken: "That name is taken. Try another.",
  name_too_soon: "You can change your name once a week.",
  arena_closed: "This arena has closed. Join the next one.",
  already_played: "You've already played this arena.",
  already_submitted: "Your run is already in.",
  too_late: "This arena closed before your run arrived.",
  invalid_run: "Your run couldn't be scored.",
  report_limit: "You've reached today's report limit.",
  answer_key_empty: "The arena isn't set up yet.",
  room_not_found: "No room has that code. Check it and try again.",
  room_invalid: "Choose a discipline and a length for the room.",
  room_limit: "You've created 10 rooms today. Try again tomorrow.",
};

/** A player-facing sentence for a server error code (or the message itself if it is already a sentence). */
export function arenaError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return MESSAGES[msg] ?? (msg.includes(" ") ? msg : "Something went wrong. Please try again.");
}

/** 1 → "1st", 2 → "2nd", 11 → "11th". */
export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

/** Milliseconds left until `untilIso`, corrected for the difference between this device's clock and the server's. */
export function timeLeft(untilIso: string, serverNowIso: string, fetchedAt: number, now = Date.now()): number {
  const skew = Date.parse(serverNowIso) - fetchedAt;
  return Math.max(0, Date.parse(untilIso) - (now + skew));
}

/** "23h 05m", "6m 05s", "48s", or "closed". */
export function formatLeft(ms: number): string {
  if (ms <= 0) return "closed";
  if (ms >= 3_600_000) {
    const h = Math.floor(ms / 3_600_000);
    return `${h}h ${String(Math.floor((ms % 3_600_000) / 60_000)).padStart(2, "0")}m`;
  }
  const m = Math.floor(ms / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

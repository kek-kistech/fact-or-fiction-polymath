export const DISCIPLINES = [
  "Science",
  "History",
  "Mathematics",
  "Geography",
  "Literature",
  "Technology",
  "Philosophy",
  "Economics",
  "Art History",
  "Psychology",
] as const;

export type Discipline = (typeof DISCIPLINES)[number];

export interface Fact {
  id: string;
  discipline: Discipline;
  difficulty: 1 | 2 | 3;
  isFact: boolean;
  statement: string;
  explanation: string;
  /** Key of a painted image in /public/cards (without extension). */
  image?: string;
  /** Emoji motif used for generated card art when there is no painted image. */
  motif?: string;
}

export type Mode = "daily" | "classic" | "blitz" | "review";

/** Per-card memory used to schedule what the player sees next. */
export interface CardMemory {
  seen: number;
  correct: number;
  /** Last answer was wrong: the card is due for review. */
  missed: boolean;
  lastSeen: number;
}

export interface DisciplineStat {
  answered: number;
  correct: number;
}

export interface Progress {
  version: 1;
  xp: number;
  cards: Record<string, CardMemory>;
  disciplines: Partial<Record<Discipline, DisciplineStat>>;
  bestStreak: number;
  blitzHigh: number;
  roundsPlayed: number;
  /** Daily challenge results keyed by daily number. Each entry is a string of "1"/"0" per card. */
  daily: Record<string, string>;
  /** Consecutive days with a finished daily challenge. */
  dailyStreak: number;
  lastDailyNumber: number;
  achievements: string[];
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  onboarded: boolean;
  /** The player closed the "save your progress" invitation on Home. */
  cloudPromptDismissed?: boolean;
}

export interface AnswerRecord {
  factId: string;
  correct: boolean;
  xp: number;
}

export interface RoundResult {
  mode: Mode;
  discipline: Discipline | "All";
  answers: AnswerRecord[];
  bestStreak: number;
  xp: number;
  dailyNumber?: number;
  /** Multiplayer arena run: the arena and the timed answer log the server scores. */
  arena?: { id: number; theme: string; answers: { i: number; a: boolean; t: number }[]; code?: string };
}

import type { ReactNode, SVGProps } from "react";
import type { Discipline } from "../game/types";

/**
 * Archival line icons (DESIGN.md): 24px grid, 1.25px stroke, round joins, no fills.
 * Colour comes from `currentColor`, so set it with a text class or `style.color`.
 */
type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function Icon({ size = 24, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ---------- Interface ---------- */

/** Streak: a lamp flame. */
export const FlameIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3c.6 3-3.5 5-3.5 9.2A3.5 3.5 0 0 0 12 15.7a3.5 3.5 0 0 0 3.5-3.5c0-2-1.2-3.2-1.9-4.4-.5 1.4-1.3 2-2.1 2.2C12.4 7.6 12.9 5.2 12 3Z" />
    <path d="M7 19h10M9 21h6" />
  </Icon>
);

/** Classic: a bookmarked card. */
export const BookmarkIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M10 3v7l2-1.5 2 1.5V3" />
    <path d="M8.5 14.5h7M8.5 17.5h4.5" />
  </Icon>
);

/** Blitz: an hourglass. */
export const HourglassIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 3h12M6 21h12" />
    <path d="M7.5 3c0 4.5 4.5 6 4.5 9s-4.5 4.5-4.5 9M16.5 3c0 4.5-4.5 6-4.5 9s4.5 4.5 4.5 9" />
    <path d="M9.5 19.2c.8-1.2 1.7-1.7 2.5-1.7s1.7.5 2.5 1.7" />
  </Icon>
);

/** Review mistakes: a returning arrow around a card. */
export const RevisitIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
    <path d="M18 3.5v3.7h-3.7" />
    <rect x="9.5" y="9" width="5" height="6.5" rx=".8" />
  </Icon>
);

/** Submit a fact: a quill. */
export const QuillIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 4c-6 .5-11 5-12.5 12.5L6.5 20" />
    <path d="M20 4c-1 5.5-4.5 9.8-10.5 11" />
    <path d="M10.5 11.5 14 8M4 20h7" />
  </Icon>
);

/** Mixed: a compass rose. */
export const CompassIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m12 5.5 1.8 4.7L12 12l-1.8-1.8L12 5.5ZM12 18.5l-1.8-4.7L12 12l1.8 1.8-1.8 4.7Z" />
    <path d="M12 2v1.5M12 20.5V22M2 12h1.5M20.5 12H22" />
  </Icon>
);

/** Nav: Play (a portico). */
export const PorticoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 9.5 12 4l9 5.5H3Z" />
    <path d="M5.5 9.5v8.5M10 9.5v8.5M14 9.5v8.5M18.5 9.5v8.5" />
    <path d="M3.5 18h17M2.5 20.5h19" />
  </Icon>
);

/** Nav: Progress (an astrolabe). */
export const AstrolabeIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="13" r="8" />
    <circle cx="12" cy="13" r="4.5" />
    <path d="M12 2.5V5M10.5 2.5h3M5 13h14M12 13l5-4.5" />
  </Icon>
);

/** Nav: Settings (a calibrated dial). */
export const DialIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="5.5" />
    <path d="M12 12l2.5-2.5" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Icon>
);

/* ---------- Disciplines ---------- */

const DISCIPLINE_PATHS: Record<Discipline, ReactNode> = {
  // Flask
  Science: (
    <>
      <path d="M9.5 3h5M10.5 3v5.5L5 18.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5l-5.5-10V3" />
      <path d="M7.5 14.5h9" />
    </>
  ),
  // Column
  History: (
    <>
      <path d="M5 5h14M6 3h12M7 5v1.5h10V5" />
      <path d="M8.5 6.5v11M12 6.5v11M15.5 6.5v11" />
      <path d="M7 17.5h10V19H7zM5 21h14" />
    </>
  ),
  // Dividers
  Mathematics: (
    <>
      <circle cx="12" cy="4.5" r="1.5" />
      <path d="M11.2 5.8 6 20M12.8 5.8 18 20" />
      <path d="M7.6 15.5c2.8 1.3 6 1.3 8.8 0" />
    </>
  ),
  // Globe
  Geography: (
    <>
      <circle cx="12" cy="11" r="7" />
      <path d="M5 11h14M12 4c2 2 2.8 4.5 2.8 7S14 16 12 18c-2-2-2.8-4.5-2.8-7S10 6 12 4Z" />
      <path d="M17.5 16.5A8.5 8.5 0 0 1 6 18M12 19v2.5M9 21.5h6" />
    </>
  ),
  // Open book
  Literature: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5Z" />
      <path d="M12 6.5v13" />
    </>
  ),
  // Chip
  Technology: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx=".5" />
      <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
    </>
  ),
  // Oil lamp
  Philosophy: (
    <>
      <path d="M4 15c0-2 3.5-3 8-3h5.5l2.5-2.5" />
      <path d="M4 15c0 2 3.5 3 8 3s6-1.2 6-3" />
      <path d="M8 18.5 7 21h10l-1-2.5" />
      <path d="M19.8 9.2c-.6-1.2.1-2.6.8-3.4.4 1.2 1 2 .5 3a1 1 0 0 1-1.3.4Z" />
    </>
  ),
  // Balance scales
  Economics: (
    <>
      <path d="M12 4v16M8 20h8M5 7h14" />
      <path d="m5 7-2.5 6a2.5 2.5 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7Z" />
      <circle cx="12" cy="4" r="1" />
    </>
  ),
  // Picture frame
  "Art History": (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <rect x="6.5" y="7.5" width="11" height="9" />
      <path d="m6.5 15 3.5-3.5 2.5 2.5 1.5-1.5 3.5 3" />
      <circle cx="14.5" cy="10" r=".9" />
    </>
  ),
  // Labyrinth
  Psychology: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v3M12 6.5a5.5 5.5 0 1 1-5.5 5.5" />
      <path d="M12 9.5a2.5 2.5 0 1 1-2.5 2.5" />
    </>
  ),
};

export function DisciplineIcon({ discipline, ...rest }: IconProps & { discipline: Discipline }) {
  return <Icon {...rest}>{DISCIPLINE_PATHS[discipline]}</Icon>;
}

/** Engraver's rule: a hairline ending in a lozenge and a dot, for the wordmark. */
export function RuleOrnament({ width = 44, className = "" }: { width?: number; className?: string }) {
  return (
    <svg width={width} height={10} viewBox={`0 0 ${width} 10`} fill="none" aria-hidden="true" focusable="false" className={className}>
      <path d={`M0 5H${width - 14}`} stroke="currentColor" strokeWidth={1} />
      <path d={`M${width - 14} 5l4-3.5 4 3.5-4 3.5Z`} stroke="currentColor" strokeWidth={1} strokeLinejoin="round" />
      <circle cx={width - 2} cy={5} r={1.25} fill="currentColor" />
    </svg>
  );
}

/** Cloud save: an archive box. */
export const ArchiveIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="4" width="17" height="4.5" rx="1" />
    <path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5" />
    <path d="M10 12h4" />
  </Icon>
);

/** Close (sheets and dialogs). */
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

/** Back (screen headers). */
export const BackIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

/** Arena: crossed laurels around a star. */
export const LaurelIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 20c-3.5-2-5-5.5-4.5-10M16 20c3.5-2 5-5.5 4.5-10" />
    <path d="M4.6 13.5c1.2.1 2.2.7 2.8 1.7M3.8 10.2c1.1.4 1.9 1.2 2.3 2.2M19.4 13.5c-1.2.1-2.2.7-2.8 1.7M20.2 10.2c-1.1.4-1.9 1.2-2.3 2.2" />
    <path d="m12 5.5 1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z" />
  </Icon>
);

/** Correct verdict. */
export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

/** Forward (Fact, next card). */
export const ForwardIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 5l7 7-7 7" />
  </Icon>
);

/** Daily habit: a calendar leaf. */
export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 14h2M12 14h2M16 14h0M8 17h2M12 17h2" />
  </Icon>
);

/** Long streak: a sunburst. */
export const SunburstIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3.5" />
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
  </Icon>
);

const ACHIEVEMENT_ICONS: Record<string, (p: IconProps) => ReactNode> = {
  "first-round": (p) => <BookmarkIcon {...p} />,
  perfect: (p) => <CheckIcon {...p} />,
  "streak-10": (p) => <FlameIcon {...p} />,
  "streak-25": (p) => <SunburstIcon {...p} />,
  "blitz-15": (p) => <HourglassIcon {...p} />,
  "daily-3": (p) => <CalendarIcon {...p} />,
  "daily-7": (p) => <RevisitIcon {...p} />,
  "all-disciplines": (p) => <CompassIcon {...p} />,
  "level-5": (p) => <LaurelIcon {...p} />,
  century: (p) => <PorticoIcon {...p} />,
};

/** An achievement's line icon, set in a seal (a hairline ring). */
export function AchievementSeal({ id, earned = true, size = 44 }: { id: string; earned?: boolean; size?: number }) {
  const Glyph = ACHIEVEMENT_ICONS[id] ?? ((p: IconProps) => <LaurelIcon {...p} />);
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full border ${earned ? "border-brass/60 bg-brass/10 text-brass" : "border-ash/60 text-ash"}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {Glyph({ size: Math.round(size * 0.5) })}
    </span>
  );
}

/** Opens outside the app. */
export const ExternalIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 5h5v5M19 5l-8 8M17 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18.5v-10A1.5 1.5 0 0 1 5.5 7H10" />
  </Icon>
);

/** Support. */
export const HeartIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 19.5s-7.5-4.4-7.5-9.7A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.2c0 5.3-7.5 9.7-7.5 9.7Z" />
  </Icon>
);

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { levelFromXp } from "../game/xp";
import type { ImageCredit } from "../data";

export function ImageCreditLine({ credit }: { credit: ImageCredit }) {
  return (
    <p className="mt-2 text-[11px] leading-snug text-slate-500">
      Image:{" "}
      <a href={credit.source} target="_blank" rel="noreferrer" className="underline decoration-slate-600">
        {credit.author || "Wikimedia Commons"}
      </a>
      {" · "}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noreferrer" className="underline decoration-slate-600">
          {credit.license}
        </a>
      ) : (
        credit.license
      )}
    </p>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "fact" | "fiction";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-amber-400 text-slate-950 hover:bg-amber-300",
  secondary: "bg-white/8 text-slate-100 border border-white/10 hover:bg-white/12",
  ghost: "text-slate-300 hover:bg-white/8",
  fact: "bg-emerald-600 text-white hover:bg-emerald-500",
  fiction: "bg-rose-600 text-white hover:bg-rose-500",
};

export function Button({ variant = "primary", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-2xl px-5 font-semibold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}

export function LevelBar({ xp, compact = false }: { xp: number; compact?: boolean }) {
  const lv = levelFromXp(xp);
  return (
    <div>
      <div className={`flex items-baseline justify-between ${compact ? "text-xs" : "text-[13px]"} font-medium`}>
        <span className="text-slate-200">
          Level {lv.level} · <span className="text-amber-300">{lv.title}</span>
        </span>
        <span className="tabular-nums text-slate-400">
          {lv.intoLevel} / {lv.levelSize} XP
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-amber-400 transition-[width] duration-500" style={{ width: `${Math.round(lv.progress * 100)}%` }} />
      </div>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div
        className="animate-sheet max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-800 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-10 w-10 rounded-full text-slate-400 hover:bg-white/10 hover:text-white">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="animate-pop fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-[60] -translate-x-1/2 rounded-2xl border border-amber-400/40 bg-ink-900 px-4 py-2.5 text-sm font-semibold text-amber-200 shadow-2xl">
      {message}
    </div>
  );
}

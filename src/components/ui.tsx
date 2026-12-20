import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { levelFromXp, toRoman } from "../game/xp";
import type { ImageCredit } from "../data";

export function ImageCreditLine({ credit }: { credit: ImageCredit }) {
  return (
    <p className="mt-2 text-[11px] leading-snug text-stone">
      Image:{" "}
      <a href={credit.source} target="_blank" rel="noreferrer" className="underline decoration-ash underline-offset-2 hover:text-parchment">
        {credit.author || "Wikimedia Commons"}
      </a>
      {" · "}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noreferrer" className="underline decoration-ash underline-offset-2 hover:text-parchment">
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
  primary: "bg-brass text-obsidian hover:bg-brass-soft",
  secondary: "border border-ash/70 bg-gallery text-parchment hover:bg-velvet",
  ghost: "text-stone hover:bg-velvet hover:text-parchment",
  fact: "border border-emerald bg-emerald/90 text-parchment hover:bg-emerald",
  fiction: "border border-terracotta bg-terracotta/90 text-parchment hover:bg-terracotta",
};

export function Button({ variant = "primary", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-5 font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}

export function LevelBar({ xp, compact = false }: { xp: number; compact?: boolean }) {
  const lv = levelFromXp(xp);
  const pct = Math.round(lv.progress * 100);
  return (
    <div>
      <div className={`flex items-baseline justify-between ${compact ? "text-xs" : "text-[13px]"} font-medium`}>
        <span className="text-parchment">
          Level <span className="font-serif font-semibold">{toRoman(lv.level)}</span> · <span className="text-brass">{lv.title}</span>
        </span>
        <span className="text-stone tabular-nums">
          {lv.intoLevel} / {lv.levelSize} XP
        </span>
      </div>
      <div
        className="mt-1.5 h-1 overflow-hidden rounded-sm bg-ash/50"
        role="progressbar"
        aria-label={`Level ${lv.level} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="h-full bg-brass transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet (centred dialog on wide screens). Behaves as a real modal: focus moves inside on open,
 * Tab stays inside, Esc closes, and focus returns to whatever opened it.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const node = panel.current;
    const items = () => [...(node?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    // Focus the dialog itself: screen readers announce its title, and no keyboard pops up on touch.
    node?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !node.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !node.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-obsidian/80 sm:items-center" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        className="animate-sheet max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-ash/70 bg-gallery p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(0,0,0,0.5)] focus:outline-none sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="sheet-title" className="font-display text-xl font-bold tracking-[-0.02em] text-parchment">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-stone hover:bg-velvet hover:text-parchment"
          >
            <CloseIcon size={22} />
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
    <div role="status" aria-live="polite" className="animate-pop fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-[60] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-brass/40 bg-gallery px-4 py-2.5 text-center text-sm font-semibold text-parchment shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
      {message}
    </div>
  );
}

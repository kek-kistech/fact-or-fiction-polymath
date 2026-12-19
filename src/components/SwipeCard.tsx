import { useRef, useState, type PointerEvent } from "react";
import type { Fact } from "../game/types";
import { DISCIPLINE_META } from "../disciplines";
import { CardArt } from "./CardArt";

const THRESHOLD = 90;

/** Swipe right for Fact, left for Fiction. Works with touch, pen and mouse. */
export function SwipeCard({
  fact,
  locked,
  verdict,
  onAnswer,
  badge,
}: {
  fact: Fact;
  locked: boolean;
  verdict: null | boolean;
  onAnswer: (saidFact: boolean) => void;
  badge?: string;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const meta = DISCIPLINE_META[fact.discipline];

  const onDown = (e: PointerEvent) => {
    if (locked) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onMove = (e: PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const mx = e.clientX - s.x;
    if (!dragging) {
      // Only start a horizontal drag; let vertical gestures scroll.
      if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(e.clientY - s.y)) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setDx(mx);
  };
  const onUp = () => {
    const wasDragging = dragging;
    start.current = null;
    setDragging(false);
    if (wasDragging && Math.abs(dx) > THRESHOLD) onAnswer(dx > 0);
    setDx(0);
  };

  const pull = Math.max(-1, Math.min(1, dx / THRESHOLD));
  return (
    <div
      className="relative touch-pan-y select-none"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{
        transform: `translateX(${dx * 0.6}px) rotate(${dx * 0.04}deg)`,
        transition: dragging ? "none" : "transform 220ms cubic-bezier(.2,.8,.2,1)",
      }}
    >
      <div
        key={fact.id}
        className={`animate-card-in overflow-hidden rounded-3xl border bg-ink-800 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] transition-colors ${
          verdict === true ? "border-emerald-400/70" : verdict === false ? "border-rose-400/70" : "border-white/10"
        }`}
      >
        <div className="relative aspect-[4/3]">
          <CardArt fact={fact} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-800 via-transparent to-black/30" />
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
            <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[13px] font-semibold backdrop-blur" style={{ color: meta.accent }}>
              {meta.icon} {fact.discipline}
            </span>
            {badge && <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[13px] font-medium tabular-nums text-slate-200 backdrop-blur">{badge}</span>}
          </div>
          {pull !== 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className={`rounded-2xl border-2 px-5 py-2 text-2xl font-black tracking-widest shadow-xl ${
                  pull > 0 ? "border-emerald-400 bg-emerald-950/85 text-emerald-300" : "border-rose-400 bg-rose-950/85 text-rose-300"
                }`}
                style={{ opacity: Math.abs(pull), transform: `scale(${0.8 + Math.abs(pull) * 0.2}) rotate(${pull > 0 ? -8 : 8}deg)` }}
              >
                {pull > 0 ? "FACT" : "FICTION"}
              </span>
            </div>
          )}
        </div>
        <p className="font-display px-5 pb-6 pt-2 text-[22px] font-semibold leading-snug text-white">{fact.statement}</p>
      </div>
    </div>
  );
}

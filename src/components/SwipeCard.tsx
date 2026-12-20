import { useRef, useState, type PointerEvent } from "react";
import type { Fact } from "../game/types";
import { DISCIPLINE_META } from "../disciplines";
import { CardArt } from "./CardArt";
import { DisciplineIcon } from "./icons";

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
        className={`animate-card-in overflow-hidden rounded-2xl border bg-gallery shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] transition-colors ${
          verdict === true ? "border-emerald" : verdict === false ? "border-terracotta" : "border-brass/[0.22]"
        }`}
      >
        <div className="relative aspect-[4/3]">
          <CardArt fact={fact} />
          {/* Gallery vignette: darkens the edges and fades the plate into the placard below. */}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_rgba(12,11,14,0.65)]" />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-gallery via-transparent to-obsidian/40" />
          <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 rounded-lg border border-ash/60 bg-obsidian/80 px-2.5 py-1 text-[13px] font-semibold text-parchment">
              <DisciplineIcon discipline={fact.discipline} size={16} style={{ color: meta.accent }} />
              {fact.discipline}
            </span>
            {badge && <span className="rounded-lg border border-ash/60 bg-obsidian/80 px-2.5 py-1 text-[13px] font-medium text-parchment tabular-nums">{badge}</span>}
          </div>
          {pull !== 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className={`rounded-lg border-2 bg-obsidian/85 px-5 py-1.5 font-serif text-2xl font-semibold tracking-[0.18em] text-parchment uppercase ${
                  pull > 0 ? "border-emerald" : "border-terracotta"
                }`}
                style={{ opacity: Math.abs(pull), transform: `rotate(${pull > 0 ? -6 : 6}deg)` }}
              >
                {pull > 0 ? "Fact" : "Fiction"}
              </span>
            </div>
          )}
        </div>
        <p className="px-5 pt-2 pb-6 font-serif text-[22px] leading-snug font-medium tracking-[-0.02em] text-parchment">{fact.statement}</p>
      </div>
    </div>
  );
}

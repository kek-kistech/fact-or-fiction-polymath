import type { Fact } from "../game/types";
import { DISCIPLINE_META } from "../disciplines";
import { hashString } from "../game/rng";

/** Painted image when the card has one; otherwise generated art from the discipline palette and the fact's motif. */
export function CardArt({ fact, className = "" }: { fact: Fact; className?: string }) {
  const meta = DISCIPLINE_META[fact.discipline];
  if (fact.image) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}cards/${fact.image}.webp`}
        alt=""
        draggable={false}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  const h = hashString(fact.id);
  const angle = h % 360;
  const cx = 20 + (h % 60);
  const cy = 15 + ((h >> 8) % 50);
  return (
    <div
      aria-hidden
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ background: `linear-gradient(${angle}deg, ${meta.from}, ${meta.to})` }}
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{ background: `radial-gradient(circle at ${cx}% ${cy}%, ${meta.accent}55, transparent 55%)` }}
      />
      <svg className="absolute inset-0 h-full w-full opacity-[0.12]" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        {Array.from({ length: 7 }, (_, i) => (
          <circle key={i} cx={200} cy={150} r={30 + i * 32} fill="none" stroke="white" strokeWidth={1} />
        ))}
      </svg>
      <span className="absolute left-4 bottom-10 text-[44px] opacity-25 select-none">{meta.icon}</span>
      <span className="absolute inset-0 flex items-center justify-center text-[96px] leading-none drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)] select-none">
        {fact.motif ?? meta.icon}
      </span>
    </div>
  );
}

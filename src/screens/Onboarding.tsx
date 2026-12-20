import { useState, type ReactNode } from "react";
import { Button } from "../components/ui";
import { BackIcon, CompassIcon, FlameIcon, ForwardIcon, RuleOrnament } from "../components/icons";

const SLIDES: { art: ReactNode; title: string; body: string }[] = [
  {
    art: <CompassIcon size={56} className="text-brass" />,
    title: "Fact or Fiction?",
    body: "Each card makes a claim from one of ten disciplines, from Science to Art History. Decide whether it's true.",
  },
  {
    art: (
      <span className="flex items-center gap-3">
        <BackIcon size={40} className="text-terracotta" />
        <span className="h-12 w-px bg-ash" />
        <ForwardIcon size={40} className="text-emerald" />
      </span>
    ),
    title: "Swipe to answer",
    body: "Swipe right for Fact and left for Fiction, or tap the buttons. Every card explains the real answer.",
  },
  {
    art: <FlameIcon size={56} className="text-brass" />,
    title: "Build your streak",
    body: "Play the Daily Challenge each day, race the clock in Blitz, and level up from Curious Mind to Polymath.",
  },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <main className="flex flex-1 flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="flex min-h-12 justify-end">
        {!last && (
          <button type="button" className="min-h-12 rounded-xl px-4 text-sm text-stone hover:bg-velvet hover:text-parchment" onClick={onDone}>
            Skip
          </button>
        )}
      </div>
      <div key={i} className="animate-card-in flex flex-1 flex-col items-center justify-center text-center">
        <div className="mb-6 grid size-32 place-items-center rounded-full border border-brass/40 bg-gallery shadow-[inset_0_0_40px_rgba(212,175,55,0.08)]">{s.art}</div>
        <h1 className="font-serif text-3xl font-semibold tracking-[-0.02em] text-parchment">{s.title}</h1>
        <RuleOrnament width={48} className="mx-auto mt-3 text-brass/70" />
        <p className="mt-3 max-w-xs text-lg leading-relaxed text-parchment/80">{s.body}</p>
      </div>
      <div className="mb-6 flex justify-center gap-2" aria-label={`Step ${i + 1} of ${SLIDES.length}`} role="img">
        {SLIDES.map((_, j) => (
          <span key={j} className={`h-1 rounded-sm transition-all ${j === i ? "w-8 bg-brass" : "w-4 bg-ash"}`} />
        ))}
      </div>
      <Button className="w-full text-lg" onClick={() => (last ? onDone() : setI(i + 1))}>
        {last ? "Start playing" : "Next"}
      </Button>
    </main>
  );
}

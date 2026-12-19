import { useState } from "react";
import { Button } from "../components/ui";

const SLIDES = [
  { icon: "🧠", title: "Fact or Fiction?", body: "Each card makes a claim from one of ten disciplines, from Science to Art History. Decide whether it's true." },
  { icon: "👉", title: "Swipe to answer", body: "Swipe right for Fact and left for Fiction, or tap the buttons. Every card explains the real answer." },
  { icon: "🔥", title: "Build your streak", body: "Play the Daily Challenge each day, race the clock in Blitz, and level up from Curious Mind to Polymath." },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <div className="flex flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="flex justify-end">
        {!last && (
          <button type="button" className="rounded-full px-3 py-2 text-sm text-slate-400 hover:text-white" onClick={onDone}>
            Skip
          </button>
        )}
      </div>
      <div key={i} className="animate-card-in flex flex-1 flex-col items-center justify-center text-center">
        <div className="mb-6 flex h-32 w-32 items-center justify-center rounded-[2rem] border border-amber-400/30 bg-amber-400/10 text-7xl">{s.icon}</div>
        <h1 className="font-display text-3xl font-bold">{s.title}</h1>
        <p className="mt-3 max-w-xs text-lg leading-relaxed text-slate-300">{s.body}</p>
      </div>
      <div className="mb-6 flex justify-center gap-2">
        {SLIDES.map((_, j) => (
          <span key={j} className={`h-2 rounded-full transition-all ${j === i ? "w-6 bg-amber-400" : "w-2 bg-white/20"}`} />
        ))}
      </div>
      <Button className="w-full text-lg" onClick={() => (last ? onDone() : setI(i + 1))}>
        {last ? "Start playing" : "Next"}
      </Button>
    </div>
  );
}

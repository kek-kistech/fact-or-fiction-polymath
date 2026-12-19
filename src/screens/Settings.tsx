import { useState } from "react";
import { useStore } from "../store";
import { ArchiveIcon } from "../components/icons";
import { canPurchase, buyPro, proPrice, restorePro } from "../platform/purchases";
import { showPrivacyOptions } from "../platform/ads";
import { PRIVACY_URL, SUPPORT_EMAIL, isNative } from "../platform/config";
import { Button, ImageCreditLine, Sheet } from "../components/ui";
import { FACTS, IMAGE_CREDITS } from "../data";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between border-b border-white/10 last:border-0">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 rounded-full bg-white/15 transition peer-checked:bg-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-300 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

export function ProSheet({ open, onClose, toast }: { open: boolean; onClose: () => void; toast: (m: string) => void }) {
  const { isPro, setPro } = useStore();
  const [busy, setBusy] = useState(false);
  const price = proPrice();
  const buy = async () => {
    setBusy(true);
    const ok = await buyPro();
    setBusy(false);
    if (ok) {
      setPro(true);
      toast("Welcome to Polymath Pro! ✨");
      onClose();
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Polymath Pro">
      <ul className="space-y-3">
        {[
          ["🚫", "No ads", "Play without interruptions"],
          ["✍️", "Submit facts", "Suggest new cards for the developer to review and add"],
          ["✨", "Double XP", "Double every round's XP without watching ads"],
          ["❤️", "Support an indie developer", "Help fund new fact packs"],
        ].map(([icon, t, d]) => (
          <li key={t} className="flex gap-3">
            <span className="text-2xl">{icon}</span>
            <div>
              <p className="font-semibold">{t}</p>
              <p className="text-sm text-slate-400">{d}</p>
            </div>
          </li>
        ))}
      </ul>
      {isPro ? (
        <p className="mt-6 text-center font-semibold text-amber-300">You're Pro. Thank you!</p>
      ) : canPurchase() ? (
        <Button className="mt-6 w-full text-lg" disabled={busy} onClick={buy}>
          {busy ? "Processing…" : `Unlock Pro · ${price} one-time`}
        </Button>
      ) : (
        <p className="mt-6 rounded-2xl bg-white/5 p-3 text-center text-sm text-slate-400">
          {isNative ? "The store is unavailable right now. Please try again later." : "Pro is available in the Android and iOS apps."}
        </p>
      )}
    </Sheet>
  );
}

export function SettingsScreen({
  onPro,
  onReplayTutorial,
  onAccount,
  toast,
}: {
  onPro: () => void;
  onReplayTutorial: () => void;
  onAccount: () => void;
  toast: (m: string) => void;
}) {
  const { settings, updateSettings, isPro, setPro, resetProgress, cloud } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const restore = async () => {
    const pro = await restorePro();
    setPro(pro);
    toast(pro ? "Purchase restored ✨" : "No previous purchase found");
  };
  const row = "flex min-h-14 w-full items-center justify-between border-b border-white/10 text-left last:border-0";
  return (
    <div className="flex-1 overflow-y-auto px-5 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">Settings</h1>

      {!isPro && (
        <button type="button" onClick={onPro} className="mt-5 w-full rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-400/20 to-transparent p-4 text-left">
          <p className="font-display text-lg font-bold text-amber-200">✨ Go Pro</p>
          <p className="text-sm text-slate-300">No ads, fact submissions and double XP, for a single one-time purchase.</p>
        </button>
      )}

      {cloud.enabled && (
        <button type="button" onClick={onAccount} className="mt-5 flex min-h-14 w-full items-center gap-3 rounded-3xl border border-ash/60 bg-gallery px-4 py-3 text-left hover:bg-velvet">
          <ArchiveIcon size={24} className="shrink-0 text-brass" />
          <span className="flex-1">
            <span className="block font-semibold text-parchment">{cloud.email ? "Account" : "Save your progress"}</span>
            <span className="block break-all text-[13px] text-stone">{cloud.email ?? "Optional free account to keep your progress across devices"}</span>
          </span>
        </button>
      )}

      <section className="mt-5 rounded-3xl border border-white/10 bg-white/5 px-4">
        <Toggle label="Sound effects" checked={settings.sound} onChange={(v) => updateSettings({ sound: v })} />
        <Toggle label="Vibration" checked={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} />
      </section>

      <section className="mt-4 rounded-3xl border border-white/10 bg-white/5 px-4">
        <button type="button" className={row} onClick={onReplayTutorial}>
          How to play <span className="text-slate-500">›</span>
        </button>
        {isNative && (
          <button type="button" className={row} onClick={restore}>
            Restore purchases <span className="text-slate-500">›</span>
          </button>
        )}
        {isNative && (
          <button type="button" className={row} onClick={async () => !(await showPrivacyOptions()) && toast("No ad privacy options apply in your region")}>
            Ad privacy choices <span className="text-slate-500">›</span>
          </button>
        )}
        {Object.keys(IMAGE_CREDITS).length > 0 && (
          <button type="button" className={row} onClick={() => setCreditsOpen(true)}>
            Image credits <span className="text-slate-500">›</span>
          </button>
        )}
        <a className={row} href={PRIVACY_URL} target="_blank" rel="noreferrer">
          Privacy policy <span className="text-slate-500">↗</span>
        </a>
        {SUPPORT_EMAIL && (
          <a className={row} href={`mailto:${SUPPORT_EMAIL}?subject=Fact%20or%20Fiction%3A%20Polymath`}>
            Contact &amp; feedback <span className="text-slate-500">↗</span>
          </a>
        )}
      </section>

      <section className="mt-4 rounded-3xl border border-white/10 bg-white/5 px-4">
        <button type="button" className={`${row} text-rose-300`} onClick={() => setConfirmReset(true)}>
          Reset all progress
        </button>
      </section>

      <p className="mt-6 text-center text-xs text-slate-500">Fact or Fiction: Polymath v{__APP_VERSION__}</p>

      <Sheet open={creditsOpen} onClose={() => setCreditsOpen(false)} title="Image credits">
        <p className="text-sm text-slate-400">Photos and artworks from Wikimedia Commons, used under their free licences. Thank you to every contributor.</p>
        <ul className="mt-3 divide-y divide-white/10">
          {FACTS.filter((f) => f.image && IMAGE_CREDITS[f.image]).map((f) => (
            <li key={f.id} className="py-2.5">
              <p className="text-sm text-slate-200">{IMAGE_CREDITS[f.image!].title}</p>
              <ImageCreditLine credit={IMAGE_CREDITS[f.image!]} />
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset progress?">
        <p className="text-slate-300">This erases your XP, streaks, stats and achievements on this device. Pro purchases are kept.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            variant="fiction"
            onClick={async () => {
              await resetProgress();
              setConfirmReset(false);
              toast("Progress reset");
            }}
          >
            Reset
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

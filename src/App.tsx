import { useCallback, useEffect, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import type { RoundResult } from "./game/types";
import type { Achievement } from "./game/achievements";
import { addXp, finishRound } from "./game/progress";
import { levelFromXp } from "./game/xp";
import { useStore } from "./store";
import { cloudEnabled, isNative } from "./platform/config";
import { maybeShowInterstitial } from "./platform/ads";
import { feedback } from "./platform/feedback";
import { Home } from "./screens/Home";
import { Play, type PlayConfig } from "./screens/Play";
import { Results } from "./screens/Results";
import { Stats } from "./screens/Stats";
import { ProSheet, SettingsScreen } from "./screens/Settings";
import { Onboarding } from "./screens/Onboarding";
import { SubmitFactSheet } from "./screens/SubmitFact";
import { AccountSheet } from "./screens/Account";
import { ArenaLobby, ArenaResults } from "./screens/Arena";
import { arena, normalizeRoomCode, ordinal } from "./platform/arena";
import { Toast } from "./components/ui";
import { AstrolabeIcon, DialIcon, PorticoIcon } from "./components/icons";

type Tab = "home" | "stats" | "settings";
type View =
  | { kind: "tab"; tab: Tab }
  | { kind: "play"; config: PlayConfig; key: number }
  | { kind: "results"; result: RoundResult; config: PlayConfig; earned: Achievement[]; leveledUp: boolean }
  | { kind: "onboarding" }
  | { kind: "arena"; code?: string }
  | { kind: "arenaResults"; result: RoundResult };

/** An invite link (?room=CODE) opens that room. Read once, then removed from the address bar. */
const INVITE_CODE = (() => {
  const code = cloudEnabled ? normalizeRoomCode(new URLSearchParams(window.location.search).get("room") ?? "") : "";
  if (!code) return undefined;
  window.history.replaceState(null, "", window.location.pathname);
  return code.length === 6 ? code : undefined;
})();

export default function App() {
  const { loaded, progress, settings, updateProgress, updateSettings, isPro, saveFailed, cloud } = useStore();
  const [view, setView] = useState<View>(INVITE_CODE ? { kind: "arena", code: INVITE_CODE } : { kind: "tab", tab: "home" });
  const [proOpen, setProOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const viewRef = useRef(view);
  viewRef.current = view;

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (!settings.onboarded && viewRef.current.kind !== "arena") setView({ kind: "onboarding" });
    if (isNative) {
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      void SplashScreen.hide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Tell the player once if this device can't save their progress (e.g. storage full or private browsing).
  useEffect(() => {
    if (saveFailed) toast(cloud.email ? "This device couldn't save progress. Your account still has it." : "Progress couldn't be saved on this device");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveFailed]);

  // Podium XP from finished arenas. Each reward is handed out once by the server.
  const claimRewards = useCallback(async () => {
    if (!cloud.email) return;
    try {
      const rewards = await arena.claimRewards();
      if (!rewards?.length) return;
      const xp = rewards.reduce((n, r) => n + r.xp, 0);
      updateProgress((p) => addXp(p, xp));
      const best = rewards.reduce((a, b) => (b.rank < a.rank ? b : a));
      toast(rewards.length === 1 ? `Arena podium: ${ordinal(best.rank)} · +${xp} XP` : `Arena podiums · +${xp} XP`);
      feedback("level");
    } catch {
      // Try again next time.
    }
  }, [cloud.email, updateProgress, toast]);

  useEffect(() => {
    if (loaded && cloud.email) void claimRewards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, cloud.email]);

  // Android hardware back button.
  useEffect(() => {
    if (!isNative) return;
    const sub = CapApp.addListener("backButton", () => {
      const v = viewRef.current;
      if (v.kind === "tab" && v.tab === "home") void CapApp.exitApp();
      else setView({ kind: "tab", tab: "home" });
    });
    return () => void sub.then((s) => s.remove());
  }, []);

  const startPlay = (config: PlayConfig) => setView({ kind: "play", config, key: Date.now() });

  const onFinish = useCallback(
    (result: RoundResult, config: PlayConfig) => {
      const before = levelFromXp(progress.xp - result.xp).level;
      let earned: Achievement[] = [];
      updateProgress((p) => {
        const r = finishRound(p, result);
        earned = r.earned;
        return r.progress;
      });
      const leveledUp = levelFromXp(progress.xp).level > before;
      if (leveledUp || earned.length) feedback("level");
      if (result.arena) {
        setView({ kind: "arenaResults", result });
        if (earned.length) toast(`Achievement: ${earned[0].title}`);
        return;
      }
      setView({ kind: "results", result, config, earned, leveledUp });
      void maybeShowInterstitial(isPro);
    },
    [progress.xp, updateProgress, isPro, toast]
  );

  if (!loaded) return <div className="flex-1" />;

  let body;
  if (view.kind === "onboarding") {
    body = (
      <Onboarding
        onDone={() => {
          updateSettings({ onboarded: true });
          setView({ kind: "tab", tab: "home" });
        }}
      />
    );
  } else if (view.kind === "play") {
    body = <Play key={view.key} config={view.config} onFinish={(r) => onFinish(r, view.config)} onQuit={() => setView({ kind: "tab", tab: "home" })} />;
  } else if (view.kind === "arena") {
    body = (
      <ArenaLobby
        key={view.code ?? "public"}
        code={view.code}
        onStart={startPlay}
        onBack={() => setView(view.code ? { kind: "arena" } : { kind: "tab", tab: "home" })}
        onAccount={() => setAccountOpen(true)}
        onOpenRoom={(code) => setView({ kind: "arena", code })}
        toast={toast}
      />
    );
  } else if (view.kind === "arenaResults") {
    body = (
      <ArenaResults
        result={view.result}
        toast={toast}
        onFinal={claimRewards}
        onNext={() => setView({ kind: "arena", code: view.result.arena?.code })}
        onHome={() => setView({ kind: "tab", tab: "home" })}
      />
    );
  } else if (view.kind === "results") {
    body = (
      <Results
        result={view.result}
        earned={view.earned}
        leveledUp={view.leveledUp}
        toast={toast}
        onAgain={() => startPlay(view.config)}
        onHome={() => setView({ kind: "tab", tab: "home" })}
      />
    );
  } else {
    body = (
      <>
        {view.tab === "home" && (
          <Home
            onPlay={startPlay}
            onPro={() => setProOpen(true)}
            onSubmitFact={() => setSubmitOpen(true)}
            onHowToPlay={() => setView({ kind: "onboarding" })}
            onAccount={() => setAccountOpen(true)}
            onArena={() => setView({ kind: "arena" })}
            toast={toast}
          />
        )}
        {view.tab === "stats" && <Stats />}
        {view.tab === "settings" && (
          <SettingsScreen
            toast={toast}
            onPro={() => setProOpen(true)}
            onReplayTutorial={() => setView({ kind: "onboarding" })}
            onAccount={() => setAccountOpen(true)}
          />
        )}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-xl border-t border-ash/60 bg-obsidian/95 pb-[env(safe-area-inset-bottom)]"
          aria-label="Main"
        >
          {(
            [
              ["home", PorticoIcon, "Play"],
              ["stats", AstrolabeIcon, "Progress"],
              ["settings", DialIcon, "Settings"],
            ] as const
          ).map(([tab, TabIcon, label]) => (
            <button
              key={tab}
              type="button"
              aria-current={view.tab === tab ? "page" : undefined}
              onClick={() => setView({ kind: "tab", tab })}
              className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition ${
                view.tab === tab ? "text-brass" : "text-stone hover:text-parchment"
              }`}
            >
              <TabIcon size={24} />
              {label}
            </button>
          ))}
        </nav>
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col">
      {body}
      <ProSheet open={proOpen} onClose={() => setProOpen(false)} toast={toast} />
      <SubmitFactSheet open={submitOpen} onClose={() => setSubmitOpen(false)} toast={toast} />
      {cloudEnabled && <AccountSheet open={accountOpen} onClose={() => setAccountOpen(false)} toast={toast} />}
      <Toast message={toastMsg} />
    </div>
  );
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Progress, Settings } from "./game/types";
import { emptyProgress, normalizeProgress } from "./game/progress";
import { loadJson, removeKey, saveJson } from "./platform/storage";
import { setFeedbackPrefs } from "./platform/feedback";
import { initPurchases } from "./platform/purchases";
import { initAds } from "./platform/ads";

const PROGRESS_KEY = "polymath.progress";
const SETTINGS_KEY = "polymath.settings";
const DEFAULT_SETTINGS: Settings = { sound: true, haptics: true, onboarded: false };

interface Store {
  loaded: boolean;
  progress: Progress;
  settings: Settings;
  isPro: boolean;
  updateProgress: (fn: (p: Progress) => Progress) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setPro: (pro: boolean) => void;
  resetProgress: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isPro, setPro] = useState(false);
  const progressRef = useRef(progress);

  useEffect(() => {
    void (async () => {
      const [p, s] = await Promise.all([loadJson<unknown>(PROGRESS_KEY), loadJson<Partial<Settings>>(SETTINGS_KEY)]);
      const prog = normalizeProgress(p);
      progressRef.current = prog;
      setProgress(prog);
      const merged = { ...DEFAULT_SETTINGS, ...(s ?? {}) };
      setSettings(merged);
      setFeedbackPrefs(merged);
      setLoaded(true);
      const pro = await initPurchases();
      setPro(pro);
      if (!pro) void initAds();
    })();
  }, []);

  const updateProgress = useCallback((fn: (p: Progress) => Progress) => {
    const next = fn(progressRef.current);
    progressRef.current = next;
    setProgress(next);
    void saveJson(PROGRESS_KEY, next);
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      setFeedbackPrefs(next);
      void saveJson(SETTINGS_KEY, next);
      return next;
    });
  }, []);

  const resetProgress = useCallback(async () => {
    const fresh = emptyProgress();
    progressRef.current = fresh;
    setProgress(fresh);
    await removeKey(PROGRESS_KEY);
  }, []);

  const value = useMemo(
    () => ({ loaded, progress, settings, isPro, updateProgress, updateSettings, setPro, resetProgress }),
    [loaded, progress, settings, isPro, updateProgress, updateSettings, resetProgress],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

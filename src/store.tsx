import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Progress, Settings } from "./game/types";
import { emptyProgress, mergeProgress, normalizeProgress } from "./game/progress";
import { cloudEnabled } from "./platform/config";
import * as account from "./platform/account";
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
  /** True once a progress save has failed on this device (shown to the player once). */
  saveFailed: boolean;
  /** Optional cloud save. `enabled` is false when no backend is configured. */
  cloud: {
    enabled: boolean;
    email: string | null;
    status: "idle" | "syncing" | "saved" | "offline";
    createAccount: (email: string, password: string) => Promise<"signed-in" | "confirm-email">;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    /** Deletes the account and its cloud copy. Progress on this device is kept. */
    deleteAccount: () => Promise<void>;
  };
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isPro, setPro] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const progressRef = useRef(progress);
  const [session, setSession] = useState<account.Session | null>(null);
  const sessionRef = useRef<account.Session | null>(null);
  const [cloudStatus, setCloudStatus] = useState<Store["cloud"]["status"]>("idle");
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const applyProgress = useCallback((next: Progress) => {
    progressRef.current = next;
    setProgress(next);
    void saveJson(PROGRESS_KEY, next).then((ok) => {
      if (!ok) setSaveFailed(true);
    });
  }, []);

  /** Pull the cloud copy, merge it with this device, and push the result back. */
  const syncNow = useCallback(async () => {
    const s = await account.currentSession();
    sessionRef.current = s;
    setSession(s);
    if (!s) return;
    setCloudStatus("syncing");
    try {
      const remote = await account.pullProgress(s);
      const merged = remote ? mergeProgress(progressRef.current, normalizeProgress(remote)) : progressRef.current;
      applyProgress(merged);
      await account.pushProgress(s, merged);
      setCloudStatus("saved");
    } catch {
      setCloudStatus("offline");
    }
  }, [applyProgress]);

  const schedulePush = useCallback(() => {
    if (!sessionRef.current) return;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      void (async () => {
        const s = await account.currentSession();
        sessionRef.current = s;
        if (!s) return setSession(null);
        setCloudStatus("syncing");
        try {
          await account.pushProgress(s, progressRef.current);
          setCloudStatus("saved");
        } catch {
          setCloudStatus("offline");
        }
      })();
    }, 1500);
  }, []);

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
      if (cloudEnabled) void syncNow();
      const pro = await initPurchases();
      setPro(pro);
      if (!pro) void initAds();
    })();
  }, []);

  const updateProgress = useCallback((fn: (p: Progress) => Progress) => {
    applyProgress(fn(progressRef.current));
    schedulePush();
  }, [applyProgress, schedulePush]);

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
    schedulePush();
  }, [schedulePush]);

  const cloud = useMemo<Store["cloud"]>(
    () => ({
      enabled: cloudEnabled,
      email: session?.email ?? null,
      status: cloudStatus,
      createAccount: async (email, password) => {
        const s = await account.signUp(email, password);
        if (!s) return "confirm-email";
        await syncNow();
        return "signed-in";
      },
      signIn: async (email, password) => {
        await account.signIn(email, password);
        await syncNow();
      },
      signOut: async () => {
        clearTimeout(pushTimer.current);
        await account.signOut(sessionRef.current);
        sessionRef.current = null;
        setSession(null);
        setCloudStatus("idle");
      },
      deleteAccount: async () => {
        clearTimeout(pushTimer.current);
        const s = await account.currentSession();
        if (s) await account.deleteAccount(s);
        sessionRef.current = null;
        setSession(null);
        setCloudStatus("idle");
      },
    }),
    [session, cloudStatus, syncNow],
  );

  const value = useMemo(
    () => ({ loaded, progress, settings, isPro, updateProgress, updateSettings, setPro, resetProgress, cloud, saveFailed }),
    [loaded, progress, settings, isPro, updateProgress, updateSettings, resetProgress, cloud, saveFailed],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

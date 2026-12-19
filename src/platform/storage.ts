import { Preferences } from "@capacitor/preferences";
import { isNative } from "./config";

/**
 * On iOS/Android, Capacitor Preferences writes to native storage (UserDefaults /
 * SharedPreferences), which the OS will not evict the way it can evict WebView localStorage.
 */
export async function loadJson<T>(key: string): Promise<T | null> {
  try {
    const value = isNative ? (await Preferences.get({ key })).value : localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

/** Returns false when the write failed (storage full, private mode, or unavailable); the game keeps working in memory. */
export async function saveJson(key: string, data: unknown): Promise<boolean> {
  try {
    const value = JSON.stringify(data);
    if (isNative) await Preferences.set({ key, value });
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    if (isNative) await Preferences.remove({ key });
    else localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

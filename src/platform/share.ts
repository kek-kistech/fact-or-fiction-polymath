import { Share } from "@capacitor/share";
import { isNative } from "./config";

/** Returns "shared", "copied", or "failed". */
export async function shareResult(text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (isNative) {
      await Share.share({ text, dialogTitle: "Share your score" });
      return "shared";
    }
    if (navigator.share) {
      await navigator.share({ text });
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError" || /cancel/i.test(String((e as Error)?.message))) return "shared";
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

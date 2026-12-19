import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { isNative } from "./config";

let ctx: AudioContext | null = null;
const prefs = { sound: true, haptics: true };

export function setFeedbackPrefs(p: { sound: boolean; haptics: boolean }) {
  prefs.sound = p.sound;
  prefs.haptics = p.haptics;
}

type Cue = "correct" | "streak" | "wrong" | "tick" | "level";

const NOTES: Record<Cue, number[]> = {
  correct: [523.25, 659.25],
  streak: [523.25, 659.25, 783.99],
  wrong: [220, 185],
  tick: [880],
  level: [523.25, 659.25, 783.99, 1046.5],
};

/** Tiny synthesized sound effects: no audio files to ship or license. */
function tone(cue: Cue) {
  if (!prefs.sound) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    NOTES[cue].forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = cue === "wrong" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(cue === "tick" ? 0.05 : 0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  } catch {
    /* audio unavailable */
  }
}

function buzz(cue: Cue) {
  if (!prefs.haptics) return;
  if (isNative) {
    if (cue === "wrong") void Haptics.notification({ type: NotificationType.Error });
    else if (cue === "level" || cue === "streak") void Haptics.notification({ type: NotificationType.Success });
    else void Haptics.impact({ style: cue === "tick" ? ImpactStyle.Light : ImpactStyle.Medium });
  } else if (navigator.vibrate) {
    navigator.vibrate(cue === "wrong" ? [30, 40, 30] : 15);
  }
}

export function feedback(cue: Cue) {
  tone(cue);
  buzz(cue);
}

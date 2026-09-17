import type { Verdict } from "@braceai/core";
import { getState } from "../app/store.js";

/**
 * Haptics + SFX (prompt §2.3 / §3.6). Only fire when the Settings toggles are ON.
 * Web limits (BUILD-NOTES D11): `navigator.vibrate` exists on Android Chrome only; iOS Safari has
 * no vibration API, so haptics are silently skipped there. Sounds are synthesized with WebAudio so
 * the app ships no audio files.
 */
export type Haptic = "impactLight" | "impactMedium" | "notificationSuccess" | "notificationWarning" | "notificationError" | "selection";

const PATTERNS: Record<Haptic, number | number[]> = {
  impactLight: 8,
  impactMedium: 18,
  selection: 5,
  notificationSuccess: [12, 40, 12],
  notificationWarning: [18, 50, 18, 50, 18],
  notificationError: [40, 60, 40],
};

export function haptic(kind: Haptic): void {
  if (!getState().settings.haptics) return;
  try {
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* unsupported */
  }
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!getState().settings.sounds) return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, gain = 0.08, type: OscillatorType = "sine"): void {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0005, start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** Soft mechanical shutter: a short filtered noise burst, ≤ 120 ms. */
export function sfxShutter(): void {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * 0.09);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;
  const g = ac.createGain();
  g.gain.value = 0.25;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

/** Three distinct verdict chimes in one key (C major), ≤ 400 ms, so they feel related. */
export function sfxVerdict(verdict: Verdict): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  switch (verdict) {
    case "Safe": // rising third: C5 → E5 → G5
      tone(ac, 523.25, t, 0.16);
      tone(ac, 659.25, t + 0.1, 0.16);
      tone(ac, 783.99, t + 0.2, 0.2);
      break;
    case "Caution": // held fifth with a soft second note: G4 → E5
      tone(ac, 392.0, t, 0.22, 0.07, "triangle");
      tone(ac, 659.25, t + 0.14, 0.24, 0.06, "triangle");
      break;
    case "Avoid": // falling minor third: E5 → C5, softer and shorter
      tone(ac, 659.25, t, 0.14, 0.07, "triangle");
      tone(ac, 523.25, t + 0.12, 0.24, 0.07, "triangle");
      break;
  }
}

export function sfxTap(): void {
  const ac = audio();
  if (!ac) return;
  tone(ac, 1200, ac.currentTime, 0.03, 0.03, "square");
}

/** Build spec `playTapFeedback()`: light haptic + click, gated by Settings. */
export function playTapFeedback(): void {
  haptic("impactLight");
  sfxTap();
}

/** Prompt §3.6 haptic/SFX map for "analysis complete". */
export function verdictFeedback(verdict: Verdict): void {
  haptic(verdict === "Safe" ? "notificationSuccess" : "notificationWarning");
  sfxVerdict(verdict);
}

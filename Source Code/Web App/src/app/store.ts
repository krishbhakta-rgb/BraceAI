import { DEFAULT_PROFILE, type BracesProfile, type IdentificationResult, type ScanResult } from "@braceai/core";
import { useSyncExternalStore } from "react";

export type Route =
  | { name: "home" }
  | { name: "scan"; mode?: "food" | "barcode" }
  | { name: "results" }
  | { name: "pick" }
  | { name: "fix" }
  | { name: "detail"; scanId: string }
  | { name: "settings" }
  | { name: "review" }
  | { name: "coming-soon"; what: string };

export interface Settings {
  sounds: boolean;
  haptics: boolean;
  animations: boolean;
  theme: "system" | "light" | "dark";
}

export type LoadStatus = "idle" | "loading" | "ready" | "error" | "unavailable";

export type ScanPhase = "capturing" | "analyzing" | "done" | "not-food" | "pick" | "failed" | "queued";

/** Everything the results card needs, produced by the camera/gallery path. */
export interface ScanSession {
  scan_id: string;
  phase: ScanPhase;
  source: "camera" | "gallery";
  captured_at: string;
  /** Object URL of the frozen frame shown on the camera and results screens (same instance, no reload). */
  frameUrl: string;
  /** Blobs kept on-device only. */
  original: Blob | null;
  inference: Blob | null;
  thumb: Blob | null;
  /** Normalized viewfinder crop in the full frame (camera only). */
  viewfinder: { x: number; y: number; w: number; h: number } | null;
  identification: IdentificationResult | null;
  result: ScanResult | null;
  timings: { preprocess: number; identify: number };
  error: string | null;
}

export interface AppState {
  route: Route;
  profile: BracesProfile;
  settings: Settings;
  db: LoadStatus;
  model: LoadStatus;
  modelProgress: number;
  online: boolean;
  session: ScanSession | null;
  toast: { message: string; type: "success" | "warning" | "error" } | null;
}

const SETTINGS_KEY = "braceai.settings.v1";
const PROFILE_KEY = "braceai.profile.v1";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : fallback;
  } catch {
    return fallback;
  }
}

function parseRoute(hash: string): Route {
  const h = hash.replace(/^#\/?/, "");
  const [head, ...rest] = h.split("/");
  switch (head) {
    case "scan":
      return { name: "scan", mode: rest[0] === "barcode" ? "barcode" : "food" };
    case "results":
      return { name: "results" };
    case "pick":
      return { name: "pick" };
    case "fix":
      return { name: "fix" };
    case "detail":
      return { name: "detail", scanId: rest[0] ?? "" };
    case "settings":
      return { name: "settings" };
    case "review":
      return { name: "review" };
    case "coming-soon":
      return { name: "coming-soon", what: decodeURIComponent(rest[0] ?? "") };
    default:
      return { name: "home" };
  }
}

export function routeToHash(r: Route): string {
  switch (r.name) {
    case "home":
      return "#/";
    case "scan":
      return r.mode === "barcode" ? "#/scan/barcode" : "#/scan";
    case "detail":
      return `#/detail/${r.scanId}`;
    case "coming-soon":
      return `#/coming-soon/${encodeURIComponent(r.what)}`;
    default:
      return `#/${r.name}`;
  }
}

let state: AppState = {
  route: parseRoute(typeof location !== "undefined" ? location.hash : ""),
  profile: load(PROFILE_KEY, DEFAULT_PROFILE),
  settings: load<Settings>(SETTINGS_KEY, { sounds: true, haptics: true, animations: true, theme: "system" }),
  db: "idle",
  model: "idle",
  modelProgress: 0,
  online: typeof navigator !== "undefined" ? navigator.onLine : true,
  session: null,
  toast: null,
};

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}

export function getState(): AppState {
  return state;
}

export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  emit();
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => selector(state),
    () => selector(state),
  );
}

export function navigate(route: Route, replace = false): void {
  const hash = routeToHash(route);
  if (replace) history.replaceState(null, "", hash);
  else location.hash = hash;
  setState({ route });
}

export function back(): void {
  history.back();
}

export function setProfile(profile: BracesProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  setState({ profile });
}

export function setSettings(patch: Partial<Settings>): void {
  const settings = { ...state.settings, ...patch };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  setState({ settings });
  applyTheme(settings);
}

export function applyTheme(settings: Settings): void {
  const root = document.documentElement;
  if (settings.theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", settings.theme);
  root.setAttribute("data-reduced-motion", settings.animations ? "false" : "true");
}

let toastTimer: number | undefined;
export function showToast(message: string, type: "success" | "warning" | "error" = "success"): void {
  setState({ toast: { message, type } });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => setState({ toast: null }), 2500);
}

/** True when the OS or the app asks for reduced motion (prompt §2.3). */
export function reducedMotion(): boolean {
  if (!state.settings.animations) return true;
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => setState({ route: parseRoute(location.hash) }));
  window.addEventListener("online", () => setState({ online: true }));
  window.addEventListener("offline", () => setState({ online: false }));
  applyTheme(state.settings);
}

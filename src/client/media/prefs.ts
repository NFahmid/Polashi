import { useSyncExternalStore } from "react";

/** Per-device media preferences. Never shared with the room. */
export interface MediaPrefs {
  sound: boolean;
  video: boolean;
}

const KEY = "polashi:media";
const DEFAULTS: MediaPrefs = { sound: true, video: true };
let current: MediaPrefs = load();
const listeners = new Set<() => void>();

function load(): MediaPrefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function setPrefs(patch: Partial<MediaPrefs>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // storage unavailable; keep in memory
  }
  listeners.forEach((l) => l());
}

export const getPrefs = () => current;

export function usePrefs(): MediaPrefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

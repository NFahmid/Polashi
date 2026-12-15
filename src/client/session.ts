import { CODE_ALPHABET } from "../shared/types";

const NAME_KEY = "polashi:name";
const PID_KEY = "polashi:pid";
const SESSION_KEY = "polashi:session";

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const savedName = () => safe(() => localStorage.getItem(NAME_KEY) ?? "", "");
export const saveName = (name: string) => safe(() => localStorage.setItem(NAME_KEY, name), undefined);

/** One id per browser tab, so a reload rejoins the same seat. */
export function playerId(): string {
  const existing = safe(() => sessionStorage.getItem(PID_KEY), null);
  if (existing) return existing;
  const id = crypto.randomUUID();
  safe(() => sessionStorage.setItem(PID_KEY, id), undefined);
  return id;
}
export const setPlayerId = (id: string) => safe(() => sessionStorage.setItem(PID_KEY, id), undefined);

export interface Session {
  code: string;
  name: string;
}
export const loadSession = (): Session | null =>
  safe(() => JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null"), null);
export const saveSession = (s: Session | null) =>
  safe(() => (s ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)) : sessionStorage.removeItem(SESSION_KEY)), undefined);

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

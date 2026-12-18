import type { Faction, Role, Settings } from "./types";

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;
export const VOYAGES = 5;
export const WINS_NEEDED = 3;

/** Fleet / Mutiny split by player count (rulebook A.1). */
export const FACTION_SPLIT: Record<number, { fleet: number; mutiny: number }> = {
  5: { fleet: 3, mutiny: 2 },
  6: { fleet: 4, mutiny: 2 },
  7: { fleet: 4, mutiny: 3 },
  8: { fleet: 5, mutiny: 3 },
  9: { fleet: 6, mutiny: 3 },
  10: { fleet: 6, mutiny: 4 },
};

/** Crew size per voyage by player count (rulebook A.2). */
export const CREW_SIZES: Record<number, number[]> = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};

export const ROLE_FACTION: Record<Role, Faction> = {
  siraj: "fleet",
  navigator: "fleet",
  firstMate: "fleet",
  lutfunnisa: "fleet",
  sinfray: "fleet",
  debshi: "fleet",
  ringleader: "mutiny",
  siren: "mutiny",
  ghost: "mutiny",
  castaway: "mutiny",
};

export const DEFAULT_SETTINGS: Settings = {
  doubleScuttle: true,
  spyglass: false,
  timer: 0,
  tableScreen: false,
  narration: true,
};

export const TIMER_CHOICES = [0, 60, 90, 120];

/** The five characters in every game (the 5-player set: 3 Nawab, 2 EIC). */
export const BASE_FLEET: Role[] = ["siraj", "navigator", "firstMate"];
export const BASE_MUTINY: Role[] = ["ringleader", "siren"];
/** Added at random as the player count grows, keeping the faction split. */
export const EXTRA_FLEET: Role[] = ["lutfunnisa", "sinfray", "debshi"];
export const EXTRA_MUTINY: Role[] = ["ghost", "castaway"];

/** Display order for characters, by faction. */
export const ROLE_ORDER: Role[] = [...BASE_FLEET, ...EXTRA_FLEET, ...BASE_MUTINY, ...EXTRA_MUTINY];

export function scuttlesToFail(players: number, voyage: number, settings: Settings): number {
  return settings.doubleScuttle && players >= 7 && voyage === 3 ? 2 : 1;
}

function shuffled<T>(xs: T[], rand?: () => number): T[] {
  const out = [...xs];
  if (!rand) return out;
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Role list for a game, or an error if the player count is out of range.
 * The base five are always in; extras are drawn at random (with `rand`) to fill each faction.
 */
export function buildRoleList(players: number, rand?: () => number): Role[] | string {
  const split = FACTION_SPLIT[players];
  if (!split) return `Need ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`;
  const fleet = [...BASE_FLEET, ...shuffled(EXTRA_FLEET, rand)].slice(0, split.fleet);
  const mutiny = [...BASE_MUTINY, ...shuffled(EXTRA_MUTINY, rand)].slice(0, split.mutiny);
  return [...fleet, ...mutiny];
}

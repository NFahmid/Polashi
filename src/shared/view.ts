import { DEFAULT_SETTINGS, ROLE_FACTION, ROLE_ORDER } from "./rules";
import { captainId } from "./engine";
import type { GameState, Intel, PlayerView } from "./types";

/** What a player learns at the start from their role. */
export function intelFor(state: GameState, me: string): Intel[] {
  const mine = state.roles[me];
  if (!mine) return [];
  const out: Intel[] = [];
  for (const p of state.players) {
    if (p.id === me) continue;
    const theirs = state.roles[p.id];
    const theirFaction = ROLE_FACTION[theirs];
    if (ROLE_FACTION[mine] === "mutiny" && mine !== "castaway") {
      if (theirFaction === "mutiny") out.push({ playerId: p.id, tag: theirs === "castaway" ? "castaway" : "mutiny" });
    } else if (mine === "navigator") {
      if (theirFaction === "mutiny" && theirs !== "ghost") out.push({ playerId: p.id, tag: "mutiny" });
    } else if (mine === "firstMate") {
      if (theirs === "navigator" || theirs === "siren") out.push({ playerId: p.id, tag: "navigatorOrSiren" });
    }
  }
  return out;
}

/**
 * The security boundary: build the state one player may see.
 * Never include other players' roles, cards, votes-in-progress or spy results.
 */
/** The pseudo-player a table screen sees the game as. Player ids may not start with "__". */
export const TABLE_ID = "__table__";

/** What a shared table screen may show: exactly what any player can see about everyone else. */
export function publicView(state: GameState, tableOnline = false): PlayerView {
  return viewFor(state, TABLE_ID, tableOnline);
}

export function viewFor(state: GameState, me: string, tableOnline = false): PlayerView {
  const over = state.phase === "over";
  // During the spoken briefing nobody has looked at their character yet.
  const hidden = state.phase === "intro";
  const myRole = hidden ? null : (state.roles[me] ?? null);
  return {
    code: state.code,
    me,
    hostId: state.hostId,
    players: state.players.map((p) => ({ ...p })),
    settings: { ...DEFAULT_SETTINGS, ...state.settings },
    phase: state.phase,
    myRole,
    myFaction: myRole ? ROLE_FACTION[myRole] : null,
    intel: hidden ? [] : intelFor(state, me),
    ready: [...state.ready],
    skipVotes: [...(state.skipVotes ?? [])],
    voyage: state.voyage,
    captainId: state.phase === "lobby" ? null : captainId(state),
    voyages: structuredClone(state.voyages),
    pending: state.pending
      ? {
          crew: [...state.pending.crew],
          voted: Object.keys(state.pending.votes),
          myVote: me in state.pending.votes ? state.pending.votes[me] : null,
        }
      : null,
    played: Object.keys(state.cards),
    myCard: state.cards[me] ?? null,
    spyglass: {
      holder: state.spyglass.holder,
      previous: [...state.spyglass.previous],
      checks: state.spyglass.checks.map((c) => ({
        by: c.by,
        target: c.target,
        afterVoyage: c.afterVoyage,
        result: over || c.by === me ? c.result : null,
      })),
    },
    guess: state.guess,
    winner: state.winner,
    winReason: state.winReason,
    roles: over ? { ...state.roles } : null,
    deadline: state.deadline ?? null,
    tableOnline,
    inPlay: ROLE_ORDER.filter((r) => Object.values(state.roles).includes(r)),
  };
}

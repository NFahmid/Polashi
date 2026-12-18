import {
  CREW_SIZES,
  DEFAULT_SETTINGS,
  TIMER_CHOICES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROLE_FACTION,
  VOYAGES,
  WINS_NEEDED,
  buildRoleList,
  scuttlesToFail,
} from "./rules";
import type { Action, Faction, GameState, VoyageRecord } from "./types";

export type Rand = () => number;
export type Result = GameState | string;

export const NAME_MAX = 16;

export function createRoom(code: string): GameState {
  return {
    code,
    hostId: "",
    players: [],
    settings: { ...DEFAULT_SETTINGS },
    ...freshGame(),
  };
}

function freshGame() {
  return {
    phase: "lobby" as const,
    roles: {},
    ready: [],
    skipVotes: [],
    voyage: 0,
    captainIdx: 0,
    voyages: [] as VoyageRecord[],
    pending: null,
    cards: {},
    spyglass: { holder: null, previous: [], checks: [] },
    guess: null,
    winner: null,
    winReason: null,
    deadline: null,
  };
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

/**
 * Add or re-attach a player. Returns the seat id the client should use
 * (may differ from the requested one when reclaiming a seat by name).
 */
export function join(
  prev: GameState,
  playerId: string,
  rawName: string,
): { state: GameState; playerId: string } | string {
  if (playerId.startsWith("__")) return "Invalid player.";
  const name = cleanName(rawName);
  if (!name) return "Enter a name.";
  const state = structuredClone(prev);
  const byId = state.players.find((p) => p.id === playerId);
  const byName = state.players.find((p) => p.name.toLowerCase() === name.toLowerCase());

  let seat = byId;
  if (!seat && byName) {
    if (byName.connected) return "That name is already taken in this room.";
    seat = byName; // reclaim a dropped seat
  }
  if (seat) {
    if (byName && byName !== seat) return "That name is already taken in this room.";
    seat.connected = true;
    if (state.phase === "lobby") seat.name = name;
  } else {
    if (state.phase !== "lobby") return "This game has already started.";
    if (state.players.length >= MAX_PLAYERS) return "This room is full.";
    seat = { id: playerId, name, connected: true };
    state.players.push(seat);
  }
  if (!state.hostId || !state.players.some((p) => p.id === state.hostId)) state.hostId = seat.id;
  return { state, playerId: seat.id };
}

export function setConnected(prev: GameState, playerId: string, connected: boolean): GameState {
  const state = structuredClone(prev);
  const p = state.players.find((x) => x.id === playerId);
  if (p) p.connected = connected;
  return state;
}

export const factionOf = (state: GameState, id: string): Faction | null =>
  state.roles[id] ? ROLE_FACTION[state.roles[id]] : null;

export const captainId = (state: GameState): string | null =>
  state.players[state.captainIdx]?.id ?? null;

export function wins(state: GameState): Record<Faction, number> {
  const w = { fleet: 0, mutiny: 0 };
  for (const v of state.voyages) if (v.winner) w[v.winner]++;
  return w;
}

function shuffle<T>(items: T[], rand: Rand): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SETTING_KEYS = ["doubleScuttle", "spyglass", "tableScreen", "narration"] as const;

/** Apply one player action. Returns the new state or an error message. */
export function reduce(prev: GameState, actor: string, action: Action, rand: Rand = Math.random, now = Date.now()): Result {
  const next = apply(prev, actor, action, rand);
  if (typeof next === "string") return next;
  return withDeadline(prev, next, now);
}

/** Starts the discussion timer whenever a new captain starts choosing a team. */
function withDeadline(prev: GameState, next: GameState, now: number): GameState {
  const seconds = next.settings.timer ?? 0;
  if (next.phase !== "propose" || !seconds) {
    next.deadline = null;
    return next;
  }
  const newTurn = prev.phase !== "propose" || prev.voyage !== next.voyage || captainId(prev) !== captainId(next);
  if (newTurn || !next.deadline) next.deadline = now + seconds * 1000;
  return next;
}

function apply(prev: GameState, actor: string, action: Action, rand: Rand): Result {
  const me = prev.players.find((p) => p.id === actor);
  if (!me) return "You're not in this room.";
  const isHost = prev.hostId === actor;
  const s = structuredClone(prev);
  const n = s.players.length;
  const ids = s.players.map((p) => p.id);

  switch (action.type) {
    case "settings": {
      if (!isHost) return "Only the host can change settings.";
      if (s.phase !== "lobby") return "Settings are locked during a game.";
      for (const k of SETTING_KEYS) {
        const v = action.settings[k];
        if (typeof v === "boolean") s.settings[k] = v;
      }
      const t = action.settings.timer;
      if (typeof t === "number" && TIMER_CHOICES.includes(t)) s.settings.timer = t;
      return s;
    }

    case "kick": {
      if (!isHost) return "Only the host can remove players.";
      if (s.phase !== "lobby") return "Players can only be removed in the lobby.";
      if (action.target === actor) return "You can't remove yourself.";
      s.players = s.players.filter((p) => p.id !== action.target);
      return s;
    }

    case "leave": {
      if (s.phase !== "lobby" && s.phase !== "over") return "You can't leave during a game.";
      s.players = s.players.filter((p) => p.id !== actor);
      if (s.hostId === actor) s.hostId = s.players.find((p) => p.connected)?.id ?? s.players[0]?.id ?? "";
      if (s.phase === "over") Object.assign(s, freshGame());
      return s;
    }

    case "claimHost": {
      const host = s.players.find((p) => p.id === s.hostId);
      if (host?.connected) return "The host is still here.";
      s.hostId = actor;
      return s;
    }

    case "start": {
      if (!isHost) return "Only the host can start.";
      if (s.phase !== "lobby") return "The game has already started.";
      if (n < MIN_PLAYERS || n > MAX_PLAYERS) return `Need ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`;
      if (s.players.some((p) => !p.connected)) return "Wait until everyone is connected.";
      const roles = buildRoleList(n, rand);
      if (typeof roles === "string") return roles;
      const dealt = shuffle(roles, rand);
      Object.assign(s, freshGame());
      s.roles = Object.fromEntries(ids.map((id, i) => [id, dealt[i]]));
      s.captainIdx = Math.floor(rand() * n);
      s.voyages = CREW_SIZES[n].map((crewSize, i) => ({
        crewSize,
        scuttlesToFail: scuttlesToFail(n, i, s.settings),
        proposals: [],
        crew: null,
        sails: null,
        scuttles: null,
        winner: null,
      }));
      s.phase = s.settings.narration === false ? "reveal" : "intro";
      return s;
    }

    case "skipIntro": {
      if (s.phase !== "intro") return "Not now.";
      const votes = s.skipVotes ?? [];
      s.skipVotes = votes.includes(actor) ? votes.filter((id) => id !== actor) : [...votes, actor];
      if (s.skipVotes.length * 2 > n) {
        s.skipVotes = [];
        s.phase = "reveal";
      }
      return s;
    }

    case "deal": {
      if (s.phase !== "intro") return "Not now.";
      if (!isHost) return "Only the host can deal the characters.";
      s.skipVotes = [];
      s.phase = "reveal";
      return s;
    }

    case "ready": {
      if (s.phase !== "reveal") return "Not now.";
      if (!s.ready.includes(actor)) s.ready.push(actor);
      if (s.ready.length === n) s.phase = "propose";
      return s;
    }

    case "propose": {
      if (s.phase !== "propose") return "Not now.";
      if (captainId(s) !== actor) return "Only the captain picks the team.";
      const crew = [...new Set(action.crew)];
      const size = s.voyages[s.voyage].crewSize;
      if (crew.length !== size) return `Pick exactly ${size} players.`;
      if (crew.some((id) => !ids.includes(id))) return "Unknown player.";
      s.pending = { crew: ids.filter((id) => crew.includes(id)), votes: {} };
      s.phase = "vote";
      return s;
    }

    case "vote": {
      if (s.phase !== "vote" || !s.pending) return "Not now.";
      if (actor in s.pending.votes) return "You've already voted.";
      s.pending.votes[actor] = action.approve;
      if (Object.keys(s.pending.votes).length < n) return s;

      const approvals = Object.values(s.pending.votes).filter(Boolean).length;
      const approved = approvals * 2 > n;
      const v = s.voyages[s.voyage];
      const captain = captainId(s)!;
      v.proposals.push({ captain, crew: s.pending.crew, votes: s.pending.votes, approved });
      if (approved) {
        v.crew = s.pending.crew;
        s.cards = {};
        s.phase = "voyage";
        if (s.settings.spyglass && s.voyage === 1 && !s.spyglass.holder) s.spyglass.holder = captain;
      } else {
        s.captainIdx = (s.captainIdx + 1) % n;
        s.phase = "propose";
      }
      s.pending = null;
      return s;
    }

    case "play": {
      if (s.phase !== "voyage") return "Not now.";
      const v = s.voyages[s.voyage];
      if (!v.crew?.includes(actor)) return "You're not on this team.";
      if (actor in s.cards) return "You've already played.";
      if (action.card !== "sail" && action.card !== "scuttle") return "Unknown card.";
      if (action.card === "scuttle" && factionOf(s, actor) === "fleet") return "The Nawab side must play Success.";
      s.cards[actor] = action.card;
      if (Object.keys(s.cards).length < v.crew.length) return s;

      const played = Object.values(s.cards);
      v.scuttles = played.filter((c) => c === "scuttle").length;
      v.sails = played.length - v.scuttles;
      v.winner = v.scuttles >= v.scuttlesToFail ? "mutiny" : "fleet";
      s.cards = {};
      s.captainIdx = (s.captainIdx + 1) % n;

      const w = wins(s);
      if (w.mutiny >= WINS_NEEDED) {
        s.phase = "over";
        s.winner = "mutiny";
        s.winReason = "voyages";
      } else if (w.fleet >= WINS_NEEDED) {
        s.phase = "guess";
      } else if (s.settings.spyglass && s.spyglass.holder && s.voyage >= 1 && s.voyage < VOYAGES - 1) {
        s.phase = "spyglass";
      } else {
        s.voyage++;
        s.phase = "propose";
      }
      return s;
    }

    case "spyglass": {
      if (s.phase !== "spyglass") return "Not now.";
      if (s.spyglass.holder !== actor) return "You don't hold the Guptochor.";
      const t = action.target;
      if (!ids.includes(t)) return "Unknown player.";
      if (t === actor) return "You can't check yourself.";
      if (s.spyglass.previous.includes(t)) return "That player has already held the Guptochor.";
      s.spyglass.checks.push({ by: actor, target: t, result: factionOf(s, t)!, afterVoyage: s.voyage });
      s.spyglass.previous.push(actor);
      s.spyglass.holder = t;
      s.voyage++;
      s.phase = "propose";
      return s;
    }

    case "guess": {
      if (s.phase !== "guess") return "Not now.";
      if (s.roles[actor] !== "ringleader") return "Only Mir Jafor makes the final guess.";
      if (!ids.includes(action.target) || action.target === actor) return "Pick another player.";
      s.guess = action.target;
      const right = s.roles[action.target] === "navigator";
      s.winner = right ? "mutiny" : "fleet";
      s.winReason = right ? "guessRight" : "guessWrong";
      s.phase = "over";
      return s;
    }

    case "playAgain": {
      if (!isHost) return "Only the host can start a new game.";
      if (s.phase !== "over") return "The game isn't over yet.";
      s.players = s.players.filter((p) => p.connected);
      Object.assign(s, freshGame());
      return s;
    }
  }
  return "Unknown action.";
}

export type Faction = "fleet" | "mutiny";

export type Role =
  | "navigator"
  | "firstMate"
  | "siraj"
  | "lutfunnisa"
  | "sinfray"
  | "debshi"
  | "ringleader"
  | "ghost"
  | "siren"
  | "castaway";

export type Card = "sail" | "scuttle";

export type Phase =
  | "lobby"
  /** The spoken rules briefing, before characters are shown. */
  | "intro"
  | "reveal"
  | "propose"
  | "vote"
  | "voyage"
  | "spyglass"
  | "guess"
  | "over";

export interface Settings {
  /** Voyage 4 needs two Scuttles to fail when 7+ players. */
  doubleScuttle: boolean;
  spyglass: boolean;
  /** Seconds of discussion before each team proposal; 0 = no timer. */
  timer: number;
  /** A shared TV/laptop screen plays the media; phones stay quiet. */
  tableScreen: boolean;
  /** Spoken rules briefing before the characters are dealt. */
  narration: boolean;
}

export interface Player {
  id: string;
  name: string;
  connected: boolean;
}

export interface Proposal {
  captain: string;
  crew: string[];
  votes: Record<string, boolean>;
  approved: boolean;
}

export interface VoyageRecord {
  crewSize: number;
  scuttlesToFail: number;
  proposals: Proposal[];
  crew: string[] | null;
  sails: number | null;
  scuttles: number | null;
  winner: Faction | null;
}

export interface SpyCheck {
  by: string;
  target: string;
  result: Faction;
  afterVoyage: number;
}

export type WinReason = "voyages" | "guessRight" | "guessWrong";

/** Full authoritative state. Lives only on the server. */
export interface GameState {
  code: string;
  hostId: string;
  players: Player[];
  settings: Settings;
  phase: Phase;
  roles: Record<string, Role>;
  ready: string[];
  /** Players who voted to skip the spoken briefing. */
  skipVotes?: string[];
  voyage: number;
  captainIdx: number;
  voyages: VoyageRecord[];
  pending: { crew: string[]; votes: Record<string, boolean> } | null;
  cards: Record<string, Card>;
  spyglass: { holder: string | null; previous: string[]; checks: SpyCheck[] };
  guess: string | null;
  winner: Faction | null;
  winReason: WinReason | null;
  /** When the discussion timer runs out (ms since epoch), or null. Visual only. */
  deadline: number | null;
}

export type IntelTag = "mutiny" | "castaway" | "navigatorOrSiren";

export interface Intel {
  playerId: string;
  tag: IntelTag;
}

/** What one player is allowed to see. */
export interface PlayerView {
  code: string;
  me: string;
  hostId: string;
  players: Player[];
  settings: Settings;
  phase: Phase;
  myRole: Role | null;
  myFaction: Faction | null;
  intel: Intel[];
  ready: string[];
  skipVotes: string[];
  voyage: number;
  captainId: string | null;
  voyages: VoyageRecord[];
  pending: { crew: string[]; voted: string[]; myVote: boolean | null } | null;
  played: string[];
  myCard: Card | null;
  spyglass: {
    holder: string | null;
    previous: string[];
    checks: { by: string; target: string; afterVoyage: number; result: Faction | null }[];
  };
  guess: string | null;
  winner: Faction | null;
  winReason: WinReason | null;
  /** When the discussion timer runs out (ms since epoch), or null. Visual only. */
  deadline: number | null;
  /** Only filled in once the game is over. */
  roles: Record<string, Role> | null;
  /** Which characters are dealt this game, in a fixed order (not who has them). */
  inPlay: Role[];
  /** A table screen is on and connected, so phones stay quiet. */
  tableOnline: boolean;
}

export type Action =
  | { type: "settings"; settings: Partial<Settings> }
  | { type: "start" }
  | { type: "ready" }
  | { type: "deal" }
  /** Vote to skip the briefing (again to take it back). More than half skips it. */
  | { type: "skipIntro" }
  | { type: "propose"; crew: string[] }
  | { type: "vote"; approve: boolean }
  | { type: "play"; card: Card }
  | { type: "spyglass"; target: string }
  | { type: "guess"; target: string }
  | { type: "playAgain" }
  | { type: "kick"; target: string }
  | { type: "claimHost" }
  | { type: "leave" };

export type ClientMessage =
  | { type: "join"; playerId: string; name: string; create?: boolean }
  /** A shared table screen: watches the public game, takes no seat. */
  | { type: "watch" }
  | Action;

export type ServerMessage =
  | { type: "view"; view: PlayerView }
  | { type: "joined"; playerId: string }
  | { type: "error"; message: string; fatal?: "codeTaken" | "noRoom" | "removed" | "replaced" | "join" };

/** Room codes: 4 letters, no I or O. */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_PATTERN = /^[A-HJ-NP-Z]{4}$/;

import type { Card, Faction, IntelTag, Role } from "./types";

/**
 * Every name and description shown to players, in one place.
 * The engine uses neutral internal keys (fleet = Nawab, mutiny = EIC); only this file names them.
 */
export const GAME_NAME = "Polashi";
export const GAME_NAME_BN = "পলাশী";
export const TAGLINE = "Polashi, 1757. A game of loyalty and betrayal for 5–10 players.";

export const TERMS = {
  round: "Chapter",
  leader: "Captain",
  team: "Team",
  spy: "Guptochor",
};

/** Faction as a label (role card, chapter track). */
export const FACTION_NAME: Record<Faction, string> = {
  fleet: "Nawab",
  mutiny: "East India Company",
};

/** Short label for pills and the score line. */
export const FACTION_SHORT: Record<Faction, string> = {
  fleet: "Nawab",
  mutiny: "EIC",
};

export const WIN_TITLE: Record<Faction, string> = {
  fleet: "The Nawabs win",
  mutiny: "The Company wins",
};

export const CARD_NAME: Record<Card, string> = {
  sail: "Success",
  scuttle: "Betrayal",
};

export const ROLE_NAME: Record<Role, string> = {
  navigator: "Mir Madan",
  firstMate: "Mohan Lal",
  siraj: "Nawab Siraj-ud-Daulah",
  lutfunnisa: "Lutfunnisa Begum",
  sinfray: "Sinfray",
  debshi: "Debshi",
  ringleader: "Mir Jafor",
  ghost: "Rai Durlabh",
  siren: "Ghoseti Begum",
  castaway: "Omichand",
};

const BASIC_NAWAB =
  "You have no secret information. Read the votes and the chapter results, and send teams you trust.";

export const ROLE_BLURB: Record<Role, string> = {
  navigator:
    "You know the East India Company players, except Rai Durlabh. Steer the Nawabs quietly: if they win three chapters, Mir Jafor gets one guess at who you are.",
  firstMate:
    "You see Mir Madan and Ghoseti Begum, but not which is which. Keep the real Mir Madan hidden.",
  siraj: BASIC_NAWAB,
  lutfunnisa: BASIC_NAWAB,
  sinfray: BASIC_NAWAB,
  debshi: BASIC_NAWAB,
  ringleader:
    "You lead the East India Company and know your allies. If the Nawabs win three chapters, you get one guess at Mir Madan.",
  ghost: "You know your East India Company allies, and Mir Madan cannot see you.",
  siren: "You know your East India Company allies. Mohan Lal sees you as a possible Mir Madan.",
  castaway: "You serve the East India Company, but you don't know who your allies are. They know you.",
};

export const INTEL_LABEL: Record<IntelTag, string> = {
  mutiny: "EIC",
  castaway: "Omichand",
  navigatorOrSiren: "Mir Madan or Ghoseti Begum",
};

const ALLIES = "Your East India Company allies";

export const INTEL_HEADING: Partial<Record<Role, string>> = {
  navigator: "These players are with the East India Company",
  firstMate: "One of these is Mir Madan",
  ringleader: ALLIES,
  ghost: ALLIES,
  siren: ALLIES,
};

export const OPTION_INFO = {
  doubleScuttle: { label: "Chapter 4 needs two Betrayals", note: "With 7 or more players." },
  spyglass: { label: "Guptochor", note: "From chapter 3, the holder checks one player's side." },
  narration: { label: "Narrator", note: "A voice explains the rules before the deal, and tells the story as you play." },
  tableScreen: { label: "Table screen", note: "A TV or laptop plays the map, music and scenes. Phones stay quiet." },
} as const;

/** One line per character for the briefing: who they are and what they see. */
export const ROLE_LINE: Record<Role, string> = {
  siraj: "The Nawab of Bengal. No secret knowledge.",
  navigator: "Sees every EIC player except Rai Durlabh. Mir Jafor's final target.",
  firstMate: "Sees Mir Madan and Ghoseti Begum, but not which is which.",
  lutfunnisa: "The Nawab's wife. No secret knowledge.",
  sinfray: "French gunner for the Nawab. No secret knowledge.",
  debshi: "Loyal to the Nawab. No secret knowledge.",
  ringleader: "Knows the EIC. Makes the final guess at Mir Madan.",
  siren: "Knows the EIC. Looks like Mir Madan to Mohan Lal.",
  ghost: "Knows the EIC. Hidden from Mir Madan.",
  castaway: "Knows no one, but the EIC knows him.",
};

export const GOAL: Record<Faction, string> = {
  fleet: "Win three chapters, and keep Mir Madan hidden until the end.",
  mutiny: "Win three chapters with Betrayal, or unmask Mir Madan if the Nawabs win three.",
};

/** The five chapters follow the 1757 campaign up the Bhagirathi. */
export const PLACES = ["Kolkata", "Chandannagar", "Katowa", "Polashi", "Murshidabad"];

/** Narrator lines shown (and later voiced) as each chapter opens. */
export const CHAPTER_STORY = [
  "January 1757. Company ships ride the Hugli, and Kolkata changes hands once more.",
  "March 1757. Cannon fire over Chandannagar, as the French lose their foothold in Bengal.",
  "June 1757. The army crosses at Katowa in the rain. Letters pass in secret between the camps.",
  "23 June 1757. A mango grove at Polashi. Rain soaks the Nawab's powder, and not every general means to fight.",
  "The road to Murshidabad. Whoever holds the capital holds Bengal.",
];

export const GAME_START_LINE = "Bengal, 1757. Every face at court hides a loyalty. Look at your character in secret.";

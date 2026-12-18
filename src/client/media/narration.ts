import type { Faction, Role } from "../../shared/types";

/**
 * Every narrated line. `say` is what the voice reads (Bengali names in Bangla
 * script so they are pronounced natively); `text` is the subtitle.
 * Audio lives in public/voice/<id>.mp3, made from media/raw/narration takes.
 */
export interface Line {
  id: string;
  say: string;
  text: string;
}

const L = (id: string, say: string, text: string): Line => ({ id, say, text });

/** The spoken rules, played before characters are dealt. */
export const BRIEF_OPEN: Line[] = [
  L("brief-open",
    "Bengal, 1757. The young নবাব সিরাজউদ্দৌলা rules from মুর্শিদাবাদ... but his court is full of secrets.",
    "Bengal, 1757. The young Nawab Siraj-ud-Daulah rules from Murshidabad… but his court is full of secrets."),
  L("brief-sides",
    "Around this table sit two sides. Most of you are loyal to the নবাব. A few secretly serve the East India Company... and they know each other.",
    "Around this table sit two sides. Most of you are loyal to the Nawab. A few secretly serve the East India Company… and they know each other."),
  L("brief-cast", "These are the characters in play tonight.", "These are the characters in play tonight."),
];

export const BRIEF_ROLE: Record<Role, Line> = {
  siraj: L("role-siraj", "নবাব সিরাজউদ্দৌলা. Loyal to Bengal, with no secret knowledge.",
    "Nawab Siraj-ud-Daulah. Loyal to Bengal, with no secret knowledge."),
  navigator: L("role-navigator",
    "মীর মদন, the নবাব's most faithful commander. He knows the Company's men... all except রায়দুর্লভ. But he must stay hidden.",
    "Mir Madan, the Nawab's most faithful commander. He knows the Company's men… all except Rai Durlabh. But he must stay hidden."),
  firstMate: L("role-firstMate",
    "মোহনলাল. He sees two faces, মীর মদন and ঘসেটি বেগম... but cannot tell which is which.",
    "Mohan Lal. He sees two faces, Mir Madan and Ghoseti Begum… but cannot tell which is which."),
  lutfunnisa: L("role-lutfunnisa", "লুৎফুন্নেসা বেগম, the নবাব's wife. Loyal, with no secret knowledge.",
    "Lutfunnisa Begum, the Nawab's wife. Loyal, with no secret knowledge."),
  sinfray: L("role-sinfray", "Sinfray, the French gunner who fights for the নবাব. Loyal, with no secret knowledge.",
    "Sinfray, the French gunner who fights for the Nawab. Loyal, with no secret knowledge."),
  debshi: L("role-debshi", "Debshi, loyal to the নবাব, with no secret knowledge.",
    "Debshi, loyal to the Nawab, with no secret knowledge."),
  ringleader: L("role-ringleader",
    "মীর জাফর, commander of the army... and leader of the Company's plot. He knows his allies.",
    "Mir Jafor, commander of the army… and leader of the Company's plot. He knows his allies."),
  siren: L("role-siren",
    "ঘসেটি বেগম, the নবাব's aunt. She knows the Company's men... and to মোহনলাল, she looks like মীর মদন.",
    "Ghoseti Begum, the Nawab's aunt. She knows the Company's men… and to Mohan Lal, she looks like Mir Madan."),
  ghost: L("role-ghost", "রায়দুর্লভ. He knows the Company's men, and মীর মদন cannot see him.",
    "Rai Durlabh. He knows the Company's men, and Mir Madan cannot see him."),
  castaway: L("role-castaway", "উমিচাঁদ, the merchant. He serves the Company but knows no one... though they know him.",
    "Omichand, the merchant. He serves the Company but knows no one… though they know him."),
};

export const BRIEF_CLOSE: Line[] = [
  L("brief-chapter",
    "Each chapter, the captain chooses a team, and everyone votes. If the team is approved, its members secretly play Success... or Betrayal. A single Betrayal loses the chapter.",
    "Each chapter, the captain chooses a team, and everyone votes. If the team is approved, its members secretly play Success… or Betrayal. A single Betrayal loses the chapter."),
  L("brief-goal",
    "Win three chapters, and the নবাব's side holds Bengal. Three betrayals, and the Company takes it.",
    "Win three chapters, and the Nawab's side holds Bengal. Three betrayals, and the Company takes it."),
  L("brief-twist",
    "But even if the নবাব's side wins, মীর জাফর gets one last chance. If he can name মীর মদন... the Company wins.",
    "But even if the Nawab's side wins, Mir Jafor gets one last chance. If he can name Mir Madan… the Company wins."),
  L("brief-end", "Now, look at your character in secret. And trust no one.", "Now, look at your character in secret. And trust no one."),
];

/** The briefing for the characters actually in play, in order. */
export function briefing(inPlay: Role[]): Line[] {
  return [...BRIEF_OPEN, ...inPlay.map((r) => BRIEF_ROLE[r]), ...BRIEF_CLOSE];
}

/** In-game lines, keyed by moment. */
export const CHAPTER_LINE: Line[] = [
  L("chapter-1", "January, 1757. Company ships ride the হুগলি, and কলকাতা changes hands once more.",
    "January 1757. Company ships ride the Hugli, and Kolkata changes hands once more."),
  L("chapter-2", "March, 1757. Cannon fire over চন্দননগর, as the French lose their foothold in Bengal.",
    "March 1757. Cannon fire over Chandannagar, as the French lose their foothold in Bengal."),
  L("chapter-3", "June, 1757. The army crosses at কাটোয়া in the rain. Letters pass in secret between the camps.",
    "June 1757. The army crosses at Katowa in the rain. Letters pass in secret between the camps."),
  L("chapter-4", "The twenty-third of June, 1757. A mango grove at পলাশী. Rain soaks the নবাব's powder... and not every general means to fight.",
    "23 June 1757. A mango grove at Polashi. Rain soaks the Nawab's powder… and not every general means to fight."),
  L("chapter-5", "The road to মুর্শিদাবাদ. Whoever holds the capital... holds Bengal.",
    "The road to Murshidabad. Whoever holds the capital… holds Bengal."),
];

export const VOTE_LINE = {
  approved: L("vote-approved", "The team is approved.", "The team is approved."),
  rejected: L("vote-rejected", "Rejected. The captaincy passes on.", "Rejected. The captaincy passes on."),
};

export const RESULT_LINE: Record<Faction, Line> = {
  fleet: L("result-nawab", "Success. The chapter goes to the নবাব.", "Success. The chapter goes to the Nawab."),
  mutiny: L("result-company", "Betrayal... The chapter falls to the Company.", "Betrayal… The chapter falls to the Company."),
};

export const FINAL_GUESS_LINE = L("final-guess",
  "Three chapters to the নবাব... but it is not over. মীর জাফর has one chance to find মীর মদন.",
  "Three chapters to the Nawab… but it is not over. Mir Jafor has one chance to find Mir Madan.");

export const END_LINE: Record<Faction, Line> = {
  fleet: L("end-nawab", "The নবাব holds Bengal.", "The Nawab holds Bengal."),
  mutiny: L("end-company", "The Company takes Bengal.", "The Company takes Bengal."),
};

/** Every line, in the order they are recorded (see media/narration/takes.md). */
export const ALL_LINES: Line[] = [
  ...BRIEF_OPEN,
  ...Object.values(BRIEF_ROLE),
  ...BRIEF_CLOSE,
  ...CHAPTER_LINE,
  VOTE_LINE.approved,
  VOTE_LINE.rejected,
  RESULT_LINE.fleet,
  RESULT_LINE.mutiny,
  FINAL_GUESS_LINE,
  END_LINE.fleet,
  END_LINE.mutiny,
];

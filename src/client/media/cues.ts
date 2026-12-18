import type { Faction, PlayerView, WinReason } from "../../shared/types";

/**
 * Public game events worth a moment of drama.
 * Derived only from fields every player sees identically, so every screen
 * gets the same cues at the same time (tests/cues.test.ts enforces this).
 */
export type Cue =
  /** afterBriefing: the narrator has just explained the rules, so the moment is skipped. */
  | { type: "gameStart"; afterBriefing: boolean }
  | { type: "chapterStart"; chapter: number }
  | { type: "voteResult"; chapter: number; captain: string; crew: string[]; votes: Record<string, boolean>; approved: boolean }
  | { type: "chapterResult"; chapter: number; winner: Faction; sails: number; scuttles: number; crew: string[] }
  | { type: "spyCheck"; by: string; target: string }
  | { type: "finalGuess" }
  | { type: "gameOver"; winner: Faction; reason: WinReason; guess: string | null };

/** The slice of a view the cues are allowed to read. Nothing private. */
export function publicSlice(v: PlayerView) {
  return {
    phase: v.phase,
    voyage: v.voyage,
    voyages: v.voyages,
    checks: v.spyglass.checks.map((c) => ({ by: c.by, target: c.target })),
    winner: v.winner,
    winReason: v.winReason,
    guess: v.guess,
  };
}

type Slice = ReturnType<typeof publicSlice>;

const proposalCount = (s: Slice) => s.voyages.reduce((n, v) => n + v.proposals.length, 0);

export function deriveCues(prevView: PlayerView | null, nextView: PlayerView): Cue[] {
  if (!prevView) return [];
  const prev = publicSlice(prevView);
  const next = publicSlice(nextView);
  const out: Cue[] = [];

  // Characters are shown once the briefing (if any) is over.
  if (next.phase === "reveal" && prev.phase !== "reveal") {
    out.push({ type: "gameStart", afterBriefing: prev.phase === "intro" });
    return out;
  }
  if (next.phase === "lobby" || next.phase === "intro") return out;

  if (prev.phase === "reveal" && next.phase === "propose") {
    out.push({ type: "chapterStart", chapter: next.voyage });
    return out;
  }

  // A new vote was resolved.
  if (proposalCount(next) > proposalCount(prev)) {
    for (let i = 0; i < next.voyages.length; i++) {
      const ps = next.voyages[i].proposals;
      const before = prev.voyages[i]?.proposals.length ?? 0;
      for (let k = before; k < ps.length; k++) {
        const p = ps[k];
        out.push({ type: "voteResult", chapter: i, captain: p.captain, crew: p.crew, votes: p.votes, approved: p.approved });
      }
    }
  }

  // A chapter was decided.
  for (let i = 0; i < next.voyages.length; i++) {
    const v = next.voyages[i];
    if (v.winner && !prev.voyages[i]?.winner) {
      out.push({
        type: "chapterResult",
        chapter: i,
        winner: v.winner,
        sails: v.sails ?? 0,
        scuttles: v.scuttles ?? 0,
        crew: v.crew ?? [],
      });
    }
  }

  // The Guptochor was used.
  if (next.checks.length > prev.checks.length) {
    const c = next.checks[next.checks.length - 1];
    out.push({ type: "spyCheck", by: c.by, target: c.target });
  }

  if (next.phase === "over" && prev.phase !== "over") {
    out.push({ type: "gameOver", winner: next.winner!, reason: next.winReason!, guess: next.guess });
  } else if (next.phase === "guess" && prev.phase !== "guess") {
    out.push({ type: "finalGuess" });
  } else if (next.phase === "propose" && next.voyage > prev.voyage) {
    out.push({ type: "chapterStart", chapter: next.voyage });
  }
  return out;
}

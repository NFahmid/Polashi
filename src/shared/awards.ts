import { ROLE_FACTION } from "./rules";
import type { Role, VoyageRecord, WinReason } from "./types";

export interface Award {
  title: string;
  playerId: string;
  detail: string;
}

/**
 * End-of-game awards, worked out from the public vote history and the roles
 * (which everyone sees once the game is over).
 */
export function awards(voyages: VoyageRecord[], roles: Record<string, Role>, winReason: WinReason | null): Award[] {
  const proposals = voyages.flatMap((v) => v.proposals);
  const approved = proposals.filter((p) => p.approved);
  const isEic = (id: string) => ROLE_FACTION[roles[id]] === "mutiny";
  const ids = Object.keys(roles);
  const out: Award[] = [];

  const best = (pool: string[], score: (id: string) => number) => {
    let top: { id: string; n: number } | null = null;
    for (const id of pool) {
      const n = score(id);
      if (n > 0 && (!top || n > top.n)) top = { id, n };
    }
    return top;
  };
  const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

  const deceiver = best(ids.filter(isEic), (id) => approved.filter((p) => p.crew.includes(id)).length);
  if (deceiver) {
    out.push({
      title: "Master of Deception",
      playerId: deceiver.id,
      detail: `Trusted on ${deceiver.n} approved team${deceiver.n === 1 ? "" : "s"} while serving the Company.`,
    });
  }

  const eye = best(ids, (id) => proposals.filter((p) => p.crew.some(isEic) && p.votes[id] === false).length);
  if (eye) {
    out.push({ title: "Sharpest Eye", playerId: eye.id, detail: `Rejected a team with a traitor on it ${times(eye.n)}.` });
  }

  const shield = best(
    ids.filter((id) => !isEic(id)),
    (id) => approved.filter((p) => p.crew.includes(id)).length,
  );
  if (shield) {
    out.push({ title: "Loyal Shield", playerId: shield.id, detail: `Sent on ${shield.n} approved team${shield.n === 1 ? "" : "s"}.` });
  }

  const madan = ids.find((id) => roles[id] === "navigator");
  if (madan && winReason === "guessRight") {
    out.push({ title: "Martyr", playerId: madan, detail: "Found by Mir Jafor at the last moment." });
  } else if (madan && winReason === "guessWrong") {
    out.push({ title: "Hidden Hand", playerId: madan, detail: "Guided the Nawabs and was never found." });
  }
  return out;
}

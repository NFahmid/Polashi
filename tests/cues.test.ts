import { describe, expect, it } from "vitest";
import { captainId, createRoom, join, reduce } from "../src/shared/engine";
import { ROLE_FACTION } from "../src/shared/rules";
import { viewFor } from "../src/shared/view";
import { deriveCues, type Cue } from "../src/client/media/cues";
import type { Action, GameState } from "../src/shared/types";

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function ok(r: GameState | string): GameState {
  if (typeof r === "string") throw new Error(r);
  return r;
}

/** Plays a full random game and returns every state along the way, starting in the lobby. */
function randomGame(n: number, seed: number): GameState[] {
  const rand = seeded(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  let s = createRoom("ABCD");
  for (let i = 0; i < n; i++) s = (join(s, `p${i}`, `P${i}`) as { state: GameState }).state;
  s = ok(reduce(s, "p0", { type: "settings", settings: { spyglass: true } }));
  const states = [s];
  const step = (actor: string, a: Action) => {
    s = ok(reduce(s, actor, a, rand));
    states.push(s);
  };
  step("p0", { type: "start" });
  step("p0", { type: "deal" });
  for (const p of s.players) step(p.id, { type: "ready" });
  for (let guard = 0; guard < 500 && s.phase !== "over"; guard++) {
    const ids = s.players.map((p) => p.id);
    if (s.phase === "propose") {
      const size = s.voyages[s.voyage].crewSize;
      step(captainId(s)!, { type: "propose", crew: [...ids].sort(() => rand() - 0.5).slice(0, size) });
    } else if (s.phase === "vote") {
      for (const id of ids) step(id, { type: "vote", approve: rand() < 0.7 });
    } else if (s.phase === "voyage") {
      for (const id of s.voyages[s.voyage].crew!) {
        const betray = ROLE_FACTION[s.roles[id]] === "mutiny" && rand() < 0.5;
        step(id, { type: "play", card: betray ? "scuttle" : "sail" });
      }
    } else if (s.phase === "spyglass") {
      const holder = s.spyglass.holder!;
      step(holder, { type: "spyglass", target: pick(ids.filter((id) => id !== holder && !s.spyglass.previous.includes(id))) });
    } else if (s.phase === "guess") {
      const jafor = ids.find((id) => s.roles[id] === "ringleader")!;
      step(jafor, { type: "guess", target: pick(ids.filter((id) => id !== jafor)) });
    }
  }
  return states;
}

describe("cues", () => {
  it("are identical for every player, so no sound or animation leaks a secret", () => {
    for (let seed = 1; seed < 25; seed++) {
      const states = randomGame(5 + (seed % 6), seed);
      for (let i = 1; i < states.length; i++) {
        const per = states[i].players.map((p) =>
          JSON.stringify(deriveCues(viewFor(states[i - 1], p.id), viewFor(states[i], p.id))),
        );
        expect(new Set(per).size).toBe(1);
      }
    }
  });

  it("tell the story of a game in order", () => {
    const states = randomGame(7, 3);
    const cues: Cue[] = [];
    for (let i = 1; i < states.length; i++) cues.push(...deriveCues(viewFor(states[i - 1], "p0"), viewFor(states[i], "p0")));
    const types = cues.map((c) => c.type);
    expect(types[0]).toBe("gameStart");
    expect(types[1]).toBe("chapterStart");
    expect(types[types.length - 1]).toBe("gameOver");
    expect(types.filter((t) => t === "gameOver")).toHaveLength(1);

    const final = states[states.length - 1];
    const decided = final.voyages.filter((v) => v.winner).length;
    expect(types.filter((t) => t === "chapterResult")).toHaveLength(decided);
    const proposals = final.voyages.reduce((n, v) => n + v.proposals.length, 0);
    expect(types.filter((t) => t === "voteResult")).toHaveLength(proposals);
    // A chapter opens for every decided chapter except the last one.
    expect(types.filter((t) => t === "chapterStart")).toHaveLength(decided);
  });

  it("are empty on first load, so a reconnect doesn't replay old moments", () => {
    const states = randomGame(5, 9);
    expect(deriveCues(null, viewFor(states[states.length - 1], "p0"))).toEqual([]);
  });
});

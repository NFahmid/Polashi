import { describe, expect, it } from "vitest";
import { createRoom, join, reduce, setConnected, wins, captainId } from "../src/shared/engine";
import { CREW_SIZES, FACTION_SPLIT, ROLE_FACTION, buildRoleList, DEFAULT_SETTINGS } from "../src/shared/rules";
import { intelFor, viewFor } from "../src/shared/view";
import type { Action, GameState, Role, Settings } from "../src/shared/types";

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

function room(n: number, settings: Partial<Settings> = {}, seed = 1): GameState {
  let s = createRoom("ABCD");
  for (let i = 0; i < n; i++) {
    const r = join(s, `p${i}`, `Player ${i}`);
    if (typeof r === "string") throw new Error(r);
    s = r.state;
  }
  s = ok(reduce(s, "p0", { type: "settings", settings }));
  return ok(reduce(s, "p0", { type: "start" }, seeded(seed)));
}

function act(s: GameState, actor: string, a: Action) {
  return ok(reduce(s, actor, a));
}

function allReady(s: GameState) {
  for (const p of s.players) s = act(s, p.id, { type: "ready" });
  return s;
}

function proposeAndVote(s: GameState, crew: string[], approve: boolean | ((id: string) => boolean)) {
  s = act(s, captainId(s)!, { type: "propose", crew });
  for (const p of s.players) s = act(s, p.id, { type: "vote", approve: typeof approve === "function" ? approve(p.id) : approve });
  return s;
}

const byRole = (s: GameState, role: Role) => Object.keys(s.roles).filter((id) => s.roles[id] === role);
const fleetIds = (s: GameState) => s.players.map((p) => p.id).filter((id) => ROLE_FACTION[s.roles[id]] === "fleet");
const mutinyIds = (s: GameState) => s.players.map((p) => p.id).filter((id) => ROLE_FACTION[s.roles[id]] === "mutiny");

/** Run one voyage with a crew that's all-Fleet (win) or includes a scuttling mutineer (lose). */
function runVoyage(s: GameState, fleetWins: boolean) {
  const size = s.voyages[s.voyage].crewSize;
  const need = s.voyages[s.voyage].scuttlesToFail;
  const crew = fleetWins
    ? fleetIds(s).slice(0, size)
    : [...mutinyIds(s).slice(0, need), ...fleetIds(s)].slice(0, size);
  s = proposeAndVote(s, crew, true);
  for (const id of crew) s = act(s, id, { type: "play", card: ROLE_FACTION[s.roles[id]] === "mutiny" && !fleetWins ? "scuttle" : "sail" });
  return s;
}

describe("setup", () => {
  it.each([5, 6, 7, 8, 9, 10])("deals the right split for %i players", (n) => {
    const s = room(n);
    expect(fleetIds(s)).toHaveLength(FACTION_SPLIT[n].fleet);
    expect(mutinyIds(s)).toHaveLength(FACTION_SPLIT[n].mutiny);
    expect(byRole(s, "navigator")).toHaveLength(1);
    expect(byRole(s, "ringleader")).toHaveLength(1);
    expect(s.voyages.map((v) => v.crewSize)).toEqual(CREW_SIZES[n]);
    expect(s.phase).toBe("reveal");
  });

  it("always deals the five base characters, then random extras by faction", () => {
    expect(buildRoleList(5)).toEqual(["siraj", "navigator", "firstMate", "ringleader", "siren"]);
    for (let n = 5; n <= 10; n++) {
      const roles = buildRoleList(n, Math.random) as Role[];
      expect(roles).toHaveLength(n);
      expect(new Set(roles).size).toBe(n);
      for (const r of ["siraj", "navigator", "firstMate", "ringleader", "siren"] as Role[]) expect(roles).toContain(r);
      expect(roles.filter((r) => ROLE_FACTION[r] === "fleet")).toHaveLength(FACTION_SPLIT[n].fleet);
    }
    expect(new Set(buildRoleList(10) as Role[]).size).toBe(10);
    const picked = new Set<string>();
    for (let i = 0; i < 40; i++) (buildRoleList(7, Math.random) as Role[]).forEach((r) => picked.add(r));
    expect(["lutfunnisa", "sinfray", "debshi", "ghost", "castaway"].every((r) => picked.has(r))).toBe(true);
  });

  it("refuses to start with fewer than 5 or a disconnected player", () => {
    let s = createRoom("ABCD");
    for (let i = 0; i < 4; i++) s = (join(s, `p${i}`, `P${i}`) as { state: GameState }).state;
    expect(reduce(s, "p0", { type: "start" })).toMatch(/Need 5/);
    s = (join(s, "p4", "P4") as { state: GameState }).state;
    s = setConnected(s, "p3", false);
    expect(reduce(s, "p0", { type: "start" })).toMatch(/connected/);
  });

  it("only the host can start or change settings", () => {
    let s = createRoom("ABCD");
    for (let i = 0; i < 5; i++) s = (join(s, `p${i}`, `P${i}`) as { state: GameState }).state;
    expect(reduce(s, "p1", { type: "start" })).toMatch(/host/);
    expect(reduce(s, "p1", { type: "settings", settings: { spyglass: true } })).toMatch(/host/);
  });

  it("double scuttle only applies to voyage 4 with 7+ players", () => {
    expect(room(6).voyages.map((v) => v.scuttlesToFail)).toEqual([1, 1, 1, 1, 1]);
    expect(room(7).voyages.map((v) => v.scuttlesToFail)).toEqual([1, 1, 1, 2, 1]);
    expect(room(7, { doubleScuttle: false }).voyages.map((v) => v.scuttlesToFail)).toEqual([1, 1, 1, 1, 1]);
  });
});

describe("joining", () => {
  it("blocks duplicate names but lets a dropped player reclaim their seat", () => {
    let s = createRoom("ABCD");
    s = (join(s, "a", "Rafi") as { state: GameState }).state;
    expect(join(s, "b", "rafi")).toMatch(/taken/);
    s = setConnected(s, "a", false);
    const r = join(s, "b", "RAFI");
    expect(typeof r).not.toBe("string");
    expect((r as { playerId: string }).playerId).toBe("a");
  });

  it("blocks new players once the game has started", () => {
    const s = room(5);
    expect(join(s, "new", "Late")).toMatch(/started/);
  });
});

describe("voting and captaincy", () => {
  it("needs a strict majority; ties reject and pass the captaincy", () => {
    let s = allReady(room(6));
    const first = s.captainIdx;
    const crew = s.players.slice(0, 2).map((p) => p.id);
    const ids = s.players.map((p) => p.id);
    s = proposeAndVote(s, crew, (id) => ids.indexOf(id) < 3); // 3 of 6 = tie
    expect(s.phase).toBe("propose");
    expect(s.captainIdx).toBe((first + 1) % 6);
    expect(s.voyages[0].proposals).toHaveLength(1);
    expect(s.voyages[0].proposals[0].approved).toBe(false);
    s = proposeAndVote(s, crew, (id) => ids.indexOf(id) < 4); // 4 of 6
    expect(s.phase).toBe("voyage");
  });

  it("only the captain proposes, with the exact crew size", () => {
    const s = allReady(room(5));
    const notCaptain = s.players.find((p) => p.id !== captainId(s))!.id;
    expect(reduce(s, notCaptain, { type: "propose", crew: ["p0", "p1"] })).toMatch(/captain/);
    expect(reduce(s, captainId(s)!, { type: "propose", crew: ["p0"] })).toMatch(/exactly 2/);
  });

  it("captaincy passes after a voyage", () => {
    let s = allReady(room(5));
    const first = s.captainIdx;
    s = runVoyage(s, true);
    expect(s.captainIdx).toBe((first + 1) % 5);
    expect(s.voyage).toBe(1);
  });
});

describe("voyages", () => {
  it("the Fleet can't scuttle", () => {
    let s = allReady(room(5));
    const crew = fleetIds(s).slice(0, 2);
    s = proposeAndVote(s, crew, true);
    expect(reduce(s, crew[0], { type: "play", card: "scuttle" })).toMatch(/must play Success/);
  });

  it("only crew members play", () => {
    let s = allReady(room(5));
    const crew = fleetIds(s).slice(0, 2);
    s = proposeAndVote(s, crew, true);
    const outsider = s.players.find((p) => !crew.includes(p.id))!.id;
    expect(reduce(s, outsider, { type: "play", card: "sail" })).toMatch(/not on this team/);
  });

  it("one scuttle fails a normal voyage; voyage 4 at 7+ needs two", () => {
    let s = allReady(room(7));
    s = runVoyage(s, false);
    expect(s.voyages[0].winner).toBe("mutiny");
    s = runVoyage(s, true);
    s = runVoyage(s, true);
    // Voyage 4 with one scuttle only: Fleet holds.
    const crew = [mutinyIds(s)[0], ...fleetIds(s)].slice(0, 4);
    s = proposeAndVote(s, crew, true);
    for (const id of crew) s = act(s, id, { type: "play", card: ROLE_FACTION[s.roles[id]] === "mutiny" ? "scuttle" : "sail" });
    expect(s.voyages[3]).toMatchObject({ scuttles: 1, sails: 3, winner: "fleet" });
    expect(s.phase).toBe("guess");
  });

  it("three mutiny voyages end the game", () => {
    let s = allReady(room(5));
    s = runVoyage(s, false);
    s = runVoyage(s, false);
    s = runVoyage(s, false);
    expect(s).toMatchObject({ phase: "over", winner: "mutiny", winReason: "voyages" });
  });
});

describe("final guess", () => {
  function toGuess() {
    let s = allReady(room(6));
    for (let i = 0; i < 3; i++) s = runVoyage(s, true);
    expect(s.phase).toBe("guess");
    return s;
  }

  it("only the Ringleader guesses; naming the Navigator wins for the Mutiny", () => {
    const s = toGuess();
    const ringleader = byRole(s, "ringleader")[0];
    const navigator = byRole(s, "navigator")[0];
    expect(reduce(s, navigator, { type: "guess", target: ringleader })).toMatch(/Mir Jafor/);
    expect(act(s, ringleader, { type: "guess", target: navigator })).toMatchObject({ winner: "mutiny", winReason: "guessRight" });
  });

  it("a wrong guess wins for the Fleet", () => {
    const s = toGuess();
    const ringleader = byRole(s, "ringleader")[0];
    const loyal = s.players.find((p) => ROLE_FACTION[s.roles[p.id]] === "fleet" && s.roles[p.id] !== "navigator")!.id;
    expect(act(s, ringleader, { type: "guess", target: loyal })).toMatchObject({ winner: "fleet", winReason: "guessWrong" });
  });
});

describe("intel", () => {
  it("matches each role's knowledge", () => {
    const s = room(10);
    const get = (role: Role) => intelFor(s, byRole(s, role)[0]);
    const ghost = byRole(s, "ghost")[0];
    const castaway = byRole(s, "castaway")[0];
    const navigator = byRole(s, "navigator")[0];
    const siren = byRole(s, "siren")[0];

    expect(get("navigator").map((i) => i.playerId).sort()).toEqual(mutinyIds(s).filter((id) => id !== ghost).sort());
    expect(get("firstMate").map((i) => i.playerId).sort()).toEqual([navigator, siren].sort());
    expect(get("firstMate").every((i) => i.tag === "navigatorOrSiren")).toBe(true);
    for (const r of ["siraj", "lutfunnisa", "sinfray", "debshi"] as Role[]) expect(get(r)).toEqual([]);
    expect(get("castaway")).toEqual([]);
    const ring = get("ringleader");
    expect(ring).toHaveLength(3);
    expect(ring.find((i) => i.playerId === castaway)?.tag).toBe("castaway");
  });
});

describe("spyglass", () => {
  it("goes to the voyage 2 captain and passes to whoever is checked", () => {
    let s = allReady(room(7, { spyglass: true }));
    s = runVoyage(s, true);
    const v2captain = captainId(s)!;
    s = runVoyage(s, false);
    expect(s.phase).toBe("spyglass");
    expect(s.spyglass.holder).toBe(v2captain);
    expect(reduce(s, v2captain, { type: "spyglass", target: v2captain })).toMatch(/yourself/);
    const target = s.players.find((p) => p.id !== v2captain)!.id;
    s = act(s, v2captain, { type: "spyglass", target });
    expect(s.spyglass.holder).toBe(target);
    expect(s.spyglass.checks[0].result).toBe(ROLE_FACTION[s.roles[target]]);
    expect(s.phase).toBe("propose");
    expect(s.voyage).toBe(2);
    // The new holder can't check the previous holder.
    s = runVoyage(s, true);
    expect(s.phase).toBe("spyglass");
    expect(reduce(s, target, { type: "spyglass", target: v2captain })).toMatch(/already held/);
  });

  it("isn't used after voyage 1 or when the game ends", () => {
    let s = allReady(room(5, { spyglass: true }));
    s = runVoyage(s, true);
    expect(s.phase).toBe("propose");
  });
});

describe("redaction", () => {
  it("never leaks other players' roles, cards, votes or checks before the end", () => {
    for (let seed = 1; seed < 30; seed++) {
      const n = 5 + (seed % 6);
      let s = allReady(room(n, { spyglass: true }, seed));
      const rand = seeded(seed * 7);
      const states: GameState[] = [s];
      while (s.phase !== "over" && s.phase !== "guess") {
        if (s.phase === "propose") {
          const size = s.voyages[s.voyage].crewSize;
          const crew = [...s.players].sort(() => rand() - 0.5).slice(0, size).map((p) => p.id);
          s = act(s, captainId(s)!, { type: "propose", crew });
          states.push(s);
          for (const p of s.players) {
            s = act(s, p.id, { type: "vote", approve: rand() < 0.7 });
            states.push(s);
          }
        } else if (s.phase === "voyage") {
          for (const id of s.voyages[s.voyage].crew!) {
            const mut = ROLE_FACTION[s.roles[id]] === "mutiny";
            s = act(s, id, { type: "play", card: mut && rand() < 0.6 ? "scuttle" : "sail" });
            states.push(s);
          }
        } else if (s.phase === "spyglass") {
          const t = s.players.find((p) => p.id !== s.spyglass.holder && !s.spyglass.previous.includes(p.id))!.id;
          s = act(s, s.spyglass.holder!, { type: "spyglass", target: t });
          states.push(s);
        }
      }
      for (const st of states.filter((x) => x.phase !== "over")) {
        for (const p of st.players) {
          const v = viewFor(st, p.id);
          const json = JSON.stringify(v);
          expect(v.roles).toBeNull();
          // No other role names appear except via the player's own role.
          for (const other of st.players) {
            if (other.id === p.id) continue;
            expect(json).not.toContain(`"${other.id}":"${st.roles[other.id]}"`);
          }
          // Votes in progress: only who has voted, plus your own vote.
          if (v.pending) {
            expect(Object.keys(v.pending).sort()).toEqual(["crew", "myVote", "voted"]);
            expect(v.pending.myVote).toBe(st.pending!.votes[p.id] ?? null);
          }
          // Cards in progress: only who has played, plus your own card.
          expect(Object.keys(v).includes("cards")).toBe(false);
          expect(v.myCard).toBe(st.cards[p.id] ?? null);
          for (const c of v.spyglass.checks) if (c.by !== p.id) expect(c.result).toBeNull();
        }
      }
    }
  });

  it("reveals all roles once the game is over", () => {
    let s = allReady(room(5));
    for (let i = 0; i < 3; i++) s = runVoyage(s, false);
    expect(viewFor(s, "p0").roles).toEqual(s.roles);
  });

  it("a player sees their own role and faction", () => {
    const s = room(5);
    const v = viewFor(s, "p2");
    expect(v.myRole).toBe(s.roles.p2);
    expect(v.myFaction).toBe(ROLE_FACTION[s.roles.p2]);
    expect(wins(s)).toEqual({ fleet: 0, mutiny: 0 });
  });
});

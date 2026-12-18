import { describe, expect, it } from "vitest";
import { awards } from "../src/shared/awards";
import type { Proposal, Role, VoyageRecord } from "../src/shared/types";

const voyage = (proposals: Proposal[]): VoyageRecord => ({
  crewSize: 2,
  scuttlesToFail: 1,
  proposals,
  crew: null,
  sails: null,
  scuttles: null,
  winner: null,
});

const roles: Record<string, Role> = {
  a: "navigator",
  b: "siraj",
  c: "firstMate",
  d: "ringleader",
  e: "siren",
};

describe("awards", () => {
  it("names the most trusted traitor, the sharpest voter and the most trusted loyalist", () => {
    const v = [
      voyage([
        { captain: "a", crew: ["d", "b"], votes: { a: false, b: true, c: false, d: true, e: true }, approved: true },
      ]),
      voyage([
        { captain: "b", crew: ["d", "e"], votes: { a: false, b: false, c: false, d: true, e: true }, approved: false },
        { captain: "c", crew: ["b", "c"], votes: { a: true, b: true, c: true, d: true, e: true }, approved: true },
      ]),
    ];
    const got = Object.fromEntries(awards(v, roles, "guessWrong").map((x) => [x.title, x.playerId]));
    expect(got["Master of Deception"]).toBe("d");
    expect(got["Sharpest Eye"]).toBe("a");
    expect(got["Loyal Shield"]).toBe("b");
    expect(got["Hidden Hand"]).toBe("a");
  });

  it("gives Martyr to Mir Madan when found, and skips awards nobody earned", () => {
    const got = awards([voyage([])], roles, "guessRight");
    expect(got).toEqual([{ title: "Martyr", playerId: "a", detail: expect.any(String) }]);
  });
});

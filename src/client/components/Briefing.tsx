import Seal from "./Seal";
import { ROLE_FACTION } from "../../shared/rules";
import { FACTION_NAME, GOAL, ROLE_LINE, ROLE_NAME } from "../../shared/theme";
import type { Faction, PlayerView } from "../../shared/types";

/** Short briefing: your goal, then every character in this game, your side first. */
export default function Briefing({ view }: { view: PlayerView }) {
  const mine = view.myFaction;
  if (!mine) return null;
  const other: Faction = mine === "fleet" ? "mutiny" : "fleet";

  return (
    <div className="space-y-5">
      <div className={`rounded-xl px-4 py-3 ${mine === "fleet" ? "bg-fleet-soft" : "bg-mutiny-soft"}`}>
        <p className={`text-[12px] font-semibold tracking-[0.08em] uppercase ${mine === "fleet" ? "text-fleet" : "text-mutiny"}`}>
          Your goal
        </p>
        <p className="mt-0.5 text-[15px] leading-snug">{GOAL[mine]}</p>
      </div>
      <Side view={view} faction={mine} label="Your side" />
      <Side view={view} faction={other} label="Against you" />
      <p className="px-1 text-[12px] leading-snug text-muted">
        These characters are in this game. Nobody is told who holds which, so claims can be lies.
      </p>
    </div>
  );
}

function Side({ view, faction, label }: { view: PlayerView; faction: Faction; label: string }) {
  const roles = view.inPlay.filter((r) => ROLE_FACTION[r] === faction);
  return (
    <section>
      <p className="mb-2 px-1 text-[13px] font-medium text-muted">
        {label} ·{" "}
        <span className={`font-semibold ${faction === "fleet" ? "text-fleet" : "text-mutiny"}`}>{FACTION_NAME[faction]}</span>
      </p>
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {roles.map((r) => (
          <li key={r} className="flex items-center gap-3 px-3 py-2.5">
            <Seal role={r} size={36} title={false} />
            <div className="min-w-0">
              <p className="text-[15px] leading-tight font-semibold">
                {ROLE_NAME[r]}
                {r === view.myRole && <span className="ml-1.5 text-[12px] font-medium text-muted">You</span>}
              </p>
              <p className="text-[13px] leading-snug text-muted">{ROLE_LINE[r]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

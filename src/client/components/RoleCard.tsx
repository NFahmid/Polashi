import { useState, type ReactNode } from "react";
import { Pill } from "./ui";
import Seal, { Rosette } from "./Seal";
import type { ScreenProps } from "../screens/Room";
import {
  FACTION_NAME,
  FACTION_SHORT,
  GAME_NAME_BN,
  INTEL_HEADING,
  INTEL_LABEL,
  ROLE_BLURB,
  ROLE_NAME,
  TERMS,
} from "../../shared/theme";

/** The player's secret character. Shows a card back until tapped, so nobody nearby sees it. */
export default function RoleCard({
  view,
  nameOf,
  children,
  defaultShown = false,
}: ScreenProps & { children?: ReactNode; defaultShown?: boolean }) {
  const [shown, setShown] = useState(defaultShown);
  const role = view.myRole;
  const faction = view.myFaction;
  if (!role || !faction) return null;

  const myChecks = view.spyglass.checks.filter((c) => c.by === view.me && c.result);
  const showTags = role !== "firstMate";
  const fleet = faction === "fleet";

  if (!shown) {
    return (
      <button
        onClick={() => setShown(true)}
        className="relative flex h-72 w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-ink text-center text-gold-soft shadow-[0_10px_30px_-12px_rgba(43,33,24,0.6)]"
      >
        <span className="pointer-events-none absolute inset-2 rounded-xl border border-gold/50" />
        <Rosette size={92} className="text-gold" />
        <span className="font-bangla text-[22px] text-gold-soft">{GAME_NAME_BN}</span>
        <span className="text-[15px] font-semibold text-white">Tap to see your character</span>
        <span className="text-[12px] text-gold-soft/70">Make sure nobody else can see your screen.</span>
      </button>
    );
  }

  return (
    <div>
      <button
        onClick={() => setShown(false)}
        aria-label="Hide character"
        className={`relative block w-full animate-flip overflow-hidden rounded-2xl px-5 pt-6 pb-5 text-left text-white shadow-[0_12px_32px_-14px_rgba(43,33,24,0.7)] ${
          fleet ? "bg-fleet-deep" : "bg-mutiny-deep"
        }`}
      >
        <span className="pointer-events-none absolute inset-2 rounded-xl border border-gold/60" />
        <Rosette size={220} className="pointer-events-none absolute -top-16 -right-16 text-white/[0.07]" />
        <div className="relative flex items-center gap-4">
          <Seal role={role} size={84} className="animate-pop" />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold tracking-[0.12em] text-gold-soft uppercase">{FACTION_NAME[faction]}</p>
            <p className="font-display mt-0.5 text-[30px] leading-[1.05]">{ROLE_NAME[role]}</p>
          </div>
        </div>
        <p className="relative mt-4 text-[15px] leading-relaxed text-white/85">{ROLE_BLURB[role]}</p>
        <p className="relative mt-3 text-[12px] text-white/55">Tap to hide</p>
      </button>

      {view.intel.length > 0 && (
        <div className="mt-5 animate-rise">
          <p className="mb-2 text-[13px] font-medium text-muted">{INTEL_HEADING[role] ?? "You know"}</p>
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {view.intel.map((i) => (
              <li key={i.playerId} className="flex h-11 items-center justify-between px-4 text-[15px]">
                <span className="font-medium">{nameOf(i.playerId)}</span>
                {showTags && (
                  <Pill tone={i.tag === "navigatorOrSiren" ? "neutral" : "mutiny"}>{INTEL_LABEL[i.tag]}</Pill>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {myChecks.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[13px] font-medium text-muted">Your {TERMS.spy} checks</p>
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {myChecks.map((c) => (
              <li key={c.target} className="flex h-11 items-center justify-between px-4 text-[15px]">
                <span className="font-medium">{nameOf(c.target)}</span>
                <Pill tone={c.result!}>{FACTION_SHORT[c.result!]}</Pill>
              </li>
            ))}
          </ul>
        </div>
      )}

      {children && <div className="mt-6 animate-rise">{children}</div>}
    </div>
  );
}

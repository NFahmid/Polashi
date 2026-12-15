import { Pill } from "./ui";
import type { PlayerView, Proposal } from "../../shared/types";
import { TERMS } from "../../shared/theme";

interface Props {
  view: PlayerView;
  /** When set, rows become tappable for picking players. */
  pick?: {
    selected: string[];
    disabled: (id: string) => boolean;
    toggle: (id: string) => void;
  };
}

export function lastProposal(view: PlayerView): Proposal | null {
  for (let i = view.voyage; i >= 0; i--) {
    const ps = view.voyages[i]?.proposals;
    if (ps?.length) return ps[ps.length - 1];
  }
  return null;
}

export default function PlayerList({ view, pick }: Props) {
  const crew =
    view.phase === "vote"
      ? view.pending?.crew ?? []
      : view.phase === "voyage"
        ? view.voyages[view.voyage].crew ?? []
        : [];
  const showVotes = view.phase === "propose" || view.phase === "voyage" || view.phase === "spyglass";
  const last = showVotes ? lastProposal(view) : null;

  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {view.players.map((p) => {
        const selected = pick?.selected.includes(p.id) ?? false;
        const disabled = pick?.disabled(p.id) ?? false;
        let status: { text: string; tone: string } | null = null;
        if (!p.connected) status = { text: "Offline", tone: "text-faint" };
        else if (view.phase === "vote") {
          status = view.pending?.voted.includes(p.id)
            ? { text: "Voted", tone: "text-ink" }
            : { text: "Voting…", tone: "text-faint" };
        } else if (view.phase === "voyage" && crew.includes(p.id)) {
          status = view.played.includes(p.id)
            ? { text: "Played", tone: "text-ink" }
            : { text: "Choosing…", tone: "text-faint" };
        } else if (last && p.id in last.votes) {
          status = last.votes[p.id]
            ? { text: "Approved", tone: "text-fleet" }
            : { text: "Rejected", tone: "text-mutiny" };
        }

        const content = (
          <>
            {pick && (
              <span
                className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                  selected ? "border-ink bg-ink" : disabled ? "border-line bg-bg" : "border-faint"
                }`}
              >
                {selected && (
                  <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
                    <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
            )}
            <span className={`truncate text-[15px] font-medium ${disabled ? "text-faint" : ""}`}>{p.name}</span>
            {p.id === view.me && <span className="text-[13px] text-faint">You</span>}
            {p.id === view.captainId && <Pill tone="dark">{TERMS.leader}</Pill>}
            {crew.includes(p.id) && <Pill>{TERMS.team}</Pill>}
            {view.spyglass.holder === p.id && <Pill>{TERMS.spy}</Pill>}
            <span className="flex-1" />
            {status && <span className={`shrink-0 text-[13px] font-medium ${status.tone}`}>{status.text}</span>}
          </>
        );

        return (
          <li key={p.id}>
            {pick ? (
              <button
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => pick.toggle(p.id)}
                className="flex h-13 w-full items-center gap-2.5 px-4 text-left active:bg-bg"
              >
                {content}
              </button>
            ) : (
              <div className="flex h-13 items-center gap-2.5 px-4">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

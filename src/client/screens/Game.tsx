import { useEffect, useState, type ReactNode } from "react";
import { Button } from "../components/ui";
import PlayerList, { lastProposal } from "../components/PlayerList";
import VoyageTrack from "../components/VoyageTrack";
import { play } from "../media/sfx";
import Countdown from "../components/Countdown";
import type { ScreenProps } from "./Room";
import { CARD_NAME, CHAPTER_STORY, FACTION_SHORT, PLACES, ROLE_NAME, TERMS, WIN_TITLE } from "../../shared/theme";
import type { PlayerView } from "../../shared/types";

type Mode = "crew" | "spy" | "guess" | null;

function pickMode(view: PlayerView): Mode {
  if (view.phase === "propose" && view.captainId === view.me) return "crew";
  if (view.phase === "spyglass" && view.spyglass.holder === view.me) return "spy";
  if (view.phase === "guess" && view.myRole === "ringleader") return "guess";
  return null;
}

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** One or two lines describing what just happened. */
function latestNews(view: PlayerView, nameOf: (id: string) => string): ReactNode[] {
  const out: ReactNode[] = [];
  const current = view.voyages[view.voyage];
  const resolvedIdx = view.phase === "spyglass" || view.phase === "guess" ? view.voyage : view.voyage - 1;
  const resolved = view.voyages[resolvedIdx];
  const showResult = resolved?.winner && (view.phase === "spyglass" || view.phase === "guess" || current.proposals.length === 0);

  if (showResult && resolved.winner) {
    const cards = [
      ...Array<"sail">(resolved.sails ?? 0).fill("sail"),
      ...Array<"scuttle">(resolved.scuttles ?? 0).fill("scuttle"),
    ];
    out.push(
      <span className="block">
        <span key={resolvedIdx} className="mb-2 flex gap-1.5">
          {cards.map((c, i) => (
            <span
              key={i}
              className={`flex h-14 w-10 animate-flip items-center justify-center rounded-md border-2 border-gold/70 text-[10px] font-bold tracking-wide text-white uppercase [animation-fill-mode:backwards] ${
                c === "sail" ? "bg-fleet" : "bg-mutiny"
              }`}
              style={{ animationDelay: `${i * 140}ms` }}
              title={CARD_NAME[c]}
            >
              {c === "sail" ? "✓" : "✕"}
            </span>
          ))}
        </span>
        {TERMS.round} {resolvedIdx + 1}: {resolved.sails} {CARD_NAME.sail}, {resolved.scuttles} {CARD_NAME.scuttle}.{" "}
        <span className={`font-semibold ${resolved.winner === "fleet" ? "text-fleet" : "text-mutiny"}`}>
          {WIN_TITLE[resolved.winner]} it.
        </span>
      </span>,
    );
  }

  const check = view.spyglass.checks[view.spyglass.checks.length - 1];
  if (check && check.afterVoyage === view.voyage - 1 && view.phase === "propose" && current.proposals.length === 0) {
    out.push(
      check.by === view.me && check.result ? (
        <>
          You checked {nameOf(check.target)}:{" "}
          <span className={`font-semibold ${check.result === "fleet" ? "text-fleet" : "text-mutiny"}`}>
            {FACTION_SHORT[check.result]}
          </span>
          .
        </>
      ) : (
        <>
          {nameOf(check.by)} used the {TERMS.spy} on {nameOf(check.target)}.
        </>
      ),
    );
  }

  const last = lastProposal(view);
  if (last && current.proposals.length > 0 && (view.phase === "propose" || view.phase === "voyage")) {
    const yes = Object.values(last.votes).filter(Boolean).length;
    const no = Object.values(last.votes).length - yes;
    out.push(
      last.approved ? (
        <>
          {TERMS.team} approved, {yes}–{no}.
        </>
      ) : (
        <>
          {nameOf(last.captain)}'s {TERMS.team.toLowerCase()} was rejected, {yes}–{no}.
        </>
      ),
    );
  }
  return out;
}

export default function Game({ view, send, nameOf }: ScreenProps) {
  const mode = pickMode(view);
  const [selected, setSelected] = useState<string[]>([]);
  const resetKey = `${view.phase}:${view.voyage}:${view.voyages[view.voyage]?.proposals.length}`;
  useEffect(() => setSelected([]), [resetKey]);

  // Soft chime when it's your public turn: proposing as captain, or voting.
  // Never for card play or the final guess, which must stay silent.
  const myTurn =
    (view.phase === "propose" && view.captainId === view.me) || (view.phase === "vote" && view.pending?.myVote === null);
  useEffect(() => {
    if (!myTurn) return;
    const t = setTimeout(() => play("turn"), 600);
    return () => clearTimeout(t);
  }, [myTurn, resetKey]);

  const size = view.voyages[view.voyage]?.crewSize ?? 0;
  const knownMutiny = new Set(view.intel.map((i) => i.playerId));

  const pick = mode
    ? {
        selected,
        disabled: (id: string) => {
          if (mode === "crew") return !selected.includes(id) && selected.length >= size;
          if (id === view.me) return true;
          if (mode === "spy") return view.spyglass.previous.includes(id);
          return knownMutiny.has(id);
        },
        toggle: (id: string) =>
          setSelected((s) =>
            mode === "crew" ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : s.includes(id) ? [] : [id],
          ),
      }
    : undefined;

  const news = latestNews(view, nameOf);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-48">
      <VoyageTrack view={view} />
      {view.phase === "propose" && view.deadline && <Countdown deadline={view.deadline} />}
      {view.phase === "propose" && view.voyages[view.voyage]?.proposals.length === 0 && (
        <div className="relative animate-rise overflow-hidden rounded-2xl border border-gold/40 bg-gold-soft/60 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-gold uppercase">
            {TERMS.round} {view.voyage + 1} · {PLACES[view.voyage]}
          </p>
          <p className="font-display mt-0.5 text-[18px] leading-snug">{CHAPTER_STORY[view.voyage]}</p>
        </div>
      )}
      {news.length > 0 && (
        <div className="space-y-1 px-1 text-[14px] text-muted">
          {news.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}
      <PlayerList view={view} pick={pick} />

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <ActionBar view={view} send={send} nameOf={nameOf} selected={selected} size={size} mode={mode} />
        </div>
      </footer>
    </div>
  );
}

function Prompt({ title, detail }: { title: ReactNode; detail?: ReactNode }) {
  return (
    <div className="mb-3 text-center">
      <p className="text-[16px] font-semibold">{title}</p>
      {detail && <p className="mt-0.5 text-[13px] text-muted">{detail}</p>}
    </div>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  return <p className="py-3 text-center text-[15px] text-muted">{children}</p>;
}

function ActionBar({
  view,
  send,
  nameOf,
  selected,
  size,
  mode,
}: ScreenProps & { selected: string[]; size: number; mode: Mode }) {
  const captain = nameOf(view.captainId);

  switch (view.phase) {
    case "propose":
      if (mode === "crew") {
        return (
          <>
            <Prompt
              title={`Choose ${size} for the ${TERMS.team.toLowerCase()}`}
              detail={`${selected.length} of ${size} selected · you may include yourself`}
            />
            <Button
              className="w-full"
              disabled={selected.length !== size}
              onClick={() => send({ type: "propose", crew: selected })}
            >
              Propose {TERMS.team.toLowerCase()}
            </Button>
          </>
        );
      }
      return <Waiting>{captain} is choosing a {TERMS.team.toLowerCase()} of {size}.</Waiting>;

    case "vote": {
      const pending = view.pending!;
      const crewNames = list(pending.crew.map(nameOf));
      const left = view.players.length - pending.voted.length;
      if (pending.myVote === null) {
        return (
          <>
            <Prompt title={`Send ${crewNames}?`} detail={`Proposed by ${captain}`} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => send({ type: "vote", approve: false })}>
                Reject
              </Button>
              <Button onClick={() => send({ type: "vote", approve: true })}>Approve</Button>
            </div>
          </>
        );
      }
      return (
        <Waiting>
          You {pending.myVote ? "approved" : "rejected"}. Waiting for {left} more vote{left === 1 ? "" : "s"}.
        </Waiting>
      );
    }

    case "voyage": {
      const crew = view.voyages[view.voyage].crew ?? [];
      const waitingOn = crew.filter((id) => !view.played.includes(id)).map(nameOf);
      if (crew.includes(view.me) && !view.myCard) {
        const fleet = view.myFaction === "fleet";
        return (
          <>
            <Prompt
              title="Play your card"
              detail={fleet ? `The Nawab side must play ${CARD_NAME.sail}.` : "Only the totals are revealed."}
            />
            <div className="grid grid-cols-2 gap-3">
              <PlayCard card="sail" onClick={() => send({ type: "play", card: "sail" })} />
              <PlayCard card="scuttle" disabled={fleet} onClick={() => send({ type: "play", card: "scuttle" })} />
            </div>
          </>
        );
      }
      return (
        <Waiting>
          {view.myCard ? `You played ${CARD_NAME[view.myCard]}. ` : ""}
          Waiting for {list(waitingOn)}.
        </Waiting>
      );
    }

    case "spyglass":
      if (mode === "spy") {
        return (
          <>
            <Prompt title={`Use the ${TERMS.spy}`} detail="Pick one player. Only you will see their side." />
            <Button
              className="w-full"
              disabled={selected.length !== 1}
              onClick={() => send({ type: "spyglass", target: selected[0] })}
            >
              {selected.length ? `Check ${nameOf(selected[0])}` : "Check player"}
            </Button>
          </>
        );
      }
      return <Waiting>{nameOf(view.spyglass.holder)} is using the {TERMS.spy}.</Waiting>;

    case "guess":
      if (mode === "guess") {
        return (
          <>
            <Prompt
              title={`Name ${ROLE_NAME.navigator}`}
              detail={`The Nawabs won three ${TERMS.round.toLowerCase()}s. Guess right and the Company wins.`}
            />
            <Button
              variant="mutiny"
              className="w-full"
              disabled={selected.length !== 1}
              onClick={() => send({ type: "guess", target: selected[0] })}
            >
              {selected.length ? `It's ${nameOf(selected[0])}` : "Pick a player"}
            </Button>
          </>
        );
      }
      return (
        <Waiting>
          The Nawabs won three {TERMS.round.toLowerCase()}s. {ROLE_NAME.ringleader} is naming {ROLE_NAME.navigator}.
        </Waiting>
      );
  }
  return null;
}

function PlayCard({ card, disabled, onClick }: { card: "sail" | "scuttle"; disabled?: boolean; onClick: () => void }) {
  const sail = card === "sail";
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`relative flex h-24 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl text-white shadow-[0_6px_16px_-8px_rgba(43,33,24,0.6)] transition-transform active:scale-95 disabled:opacity-30 disabled:shadow-none ${
        sail ? "bg-fleet" : "bg-mutiny"
      }`}
    >
      <span className="pointer-events-none absolute inset-1.5 rounded-lg border border-gold/60" />
      <span className="text-[22px] leading-none">{sail ? "✓" : "✕"}</span>
      <span className="font-display text-[20px] leading-none">{CARD_NAME[card]}</span>
    </button>
  );
}

import { Button, Card, Pill, SectionLabel } from "../components/ui";
import Seal, { Rosette } from "../components/Seal";
import VoyageTrack from "../components/VoyageTrack";
import type { ScreenProps } from "./Room";
import { ROLE_FACTION } from "../../shared/rules";
import { CARD_NAME, FACTION_SHORT, PLACES, ROLE_NAME, TERMS, WIN_TITLE } from "../../shared/theme";
import { awards } from "../../shared/awards";

export default function GameOver({ view, send, nameOf, onLeave }: ScreenProps & { onLeave: () => void }) {
  const winner = view.winner!;
  const roles = view.roles ?? {};
  const isHost = view.me === view.hostId;
  const youWon = view.myFaction === winner;
  const navigator = Object.keys(roles).find((id) => roles[id] === "navigator");

  const reason =
    view.winReason === "voyages"
      ? `The East India Company won three ${TERMS.round.toLowerCase()}s.`
      : view.winReason === "guessRight"
        ? `The Nawabs won three ${TERMS.round.toLowerCase()}s, but ${ROLE_NAME.ringleader} found ${ROLE_NAME.navigator}: ${nameOf(navigator)}.`
        : `The Nawabs won three ${TERMS.round.toLowerCase()}s, and ${ROLE_NAME.ringleader} named ${nameOf(view.guess)}, not ${ROLE_NAME.navigator}.`;

  const prizes = awards(view.voyages, roles, view.winReason);

  const order = [...view.players].sort(
    (a, b) => Number(ROLE_FACTION[roles[a.id]] === "mutiny") - Number(ROLE_FACTION[roles[b.id]] === "mutiny"),
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-36">
      <section
        className={`relative mb-4 animate-flip overflow-hidden rounded-2xl px-5 pt-6 pb-5 text-white ${
          winner === "fleet" ? "bg-fleet-deep" : "bg-mutiny-deep"
        }`}
      >
        <span className="pointer-events-none absolute inset-2 rounded-xl border border-gold/60" />
        <Rosette size={220} className="pointer-events-none absolute -top-16 -right-16 text-white/[0.07]" />
        <div className="relative flex items-center gap-4">
          <Seal role={winner === "fleet" ? "siraj" : "ringleader"} size={72} className="animate-pop" title={false} />
          <div>
            <p className="text-[12px] font-semibold tracking-[0.12em] text-gold-soft uppercase">
              {youWon ? "You won" : "You lost"}
            </p>
            <h1 className="font-display mt-0.5 text-[32px] leading-[1.05]">{WIN_TITLE[winner]}</h1>
          </div>
        </div>
        <p className="relative mt-4 text-[15px] leading-relaxed text-white/85">{reason}</p>
      </section>
      <div className="mb-8">
        <VoyageTrack view={view} />
      </div>

      <SectionLabel>Everyone's role</SectionLabel>
      <Card className="mb-6">
        <ul className="divide-y divide-line">
          {order.map((p) => {
            const role = roles[p.id];
            const f = ROLE_FACTION[role];
            return (
              <li key={p.id} className="flex h-14 items-center gap-3 px-3">
                <Seal role={role} size={34} title={false} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] leading-tight font-medium">
                    {p.name}
                    {p.id === view.me && <span className="ml-1.5 text-[12px] text-faint">You</span>}
                  </p>
                  <p className="truncate text-[13px] text-muted">{ROLE_NAME[role]}</p>
                </div>
                <Pill tone={f}>{FACTION_SHORT[f]}</Pill>
              </li>
            );
          })}
        </ul>
      </Card>

      {prizes.length > 0 && (
        <>
          <SectionLabel>Awards</SectionLabel>
          <div className="mb-6 grid grid-cols-2 gap-2">
            {prizes.map((a, k) => (
              <div
                key={a.title}
                className="animate-rise rounded-2xl border border-gold/40 bg-surface p-3 [animation-fill-mode:backwards]"
                style={{ animationDelay: `${k * 120}ms` }}
              >
                <div className="flex items-center gap-2">
                  <Seal role={roles[a.playerId]} size={28} title={false} />
                  <p className="truncate text-[14px] font-semibold">{nameOf(a.playerId)}</p>
                </div>
                <p className="font-display mt-2 text-[18px] leading-tight text-gold">{a.title}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-muted">{a.detail}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <SectionLabel>Replay</SectionLabel>
      <p className="-mt-1 mb-2 px-1 text-[12px] text-muted">
        Every team and vote. A red ring marks a Company player.
      </p>
      <div className="mb-6 space-y-3">
        {view.voyages.map((v, i) =>
          v.proposals.length ? (
            <Card key={i} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold">
                  {TERMS.round} {i + 1} · {PLACES[i]}
                </span>
                {v.winner && <Pill tone={v.winner}>{FACTION_SHORT[v.winner]}</Pill>}
              </div>
              <ol className="mt-2 space-y-3">
                {v.proposals.map((p, k) => (
                  <li key={k} className="border-t border-line pt-2.5">
                    <p className="text-[13px] text-muted">
                      <span className="font-semibold text-ink">{nameOf(p.captain)}</span> chose{" "}
                      {p.crew.map((id) => (
                        <span key={id} className={ROLE_FACTION[roles[id]] === "mutiny" ? "font-semibold text-mutiny" : "text-ink"}>
                          {nameOf(id)}
                          {id !== p.crew[p.crew.length - 1] ? ", " : ""}
                        </span>
                      ))}{" "}
                      · <span className={p.approved ? "text-fleet" : "text-mutiny"}>{p.approved ? "approved" : "rejected"}</span>
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {view.players.map((pl) =>
                        pl.id in p.votes ? (
                          <span
                            key={pl.id}
                            className={`inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-semibold ${
                              p.votes[pl.id] ? "bg-fleet-soft text-fleet" : "bg-mutiny-soft text-mutiny"
                            } ${ROLE_FACTION[roles[pl.id]] === "mutiny" ? "ring-[1.5px] ring-mutiny" : ""}`}
                          >
                            {p.votes[pl.id] ? "✓" : "✕"} {pl.name}
                          </span>
                        ) : null,
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              {v.winner && (
                <p className="mt-3 border-t border-line pt-2.5 text-[13px] text-muted">
                  Cards: {v.sails} {CARD_NAME.sail}, {v.scuttles} {CARD_NAME.scuttle}
                </p>
              )}
            </Card>
          ) : null,
        )}
      </div>

      {view.spyglass.checks.length > 0 && (
        <>
          <SectionLabel>{TERMS.spy}</SectionLabel>
          <Card className="mb-6">
            <ul className="divide-y divide-line">
              {view.spyglass.checks.map((c, i) => (
                <li key={i} className="flex h-12 items-center justify-between px-4 text-[14px]">
                  <span>
                    {nameOf(c.by)} checked {nameOf(c.target)}
                  </span>
                  {c.result && <Pill tone={c.result}>{FACTION_SHORT[c.result]}</Pill>}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-md flex-col items-center px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {isHost ? (
            <Button className="w-full" onClick={() => send({ type: "playAgain" })}>
              Play again
            </Button>
          ) : (
            <p className="py-3 text-center text-[15px] text-muted">Waiting for {nameOf(view.hostId)} to start a new game.</p>
          )}
          <Button variant="plain" className="mt-2 text-[14px]" onClick={onLeave}>
            Leave room
          </Button>
        </div>
      </footer>
    </div>
  );
}

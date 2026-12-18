import { useEffect, useState } from "react";
import PartySocket from "partysocket";
import Stage from "../media/Stage";
import Intro from "./Intro";
import { unlockAudio } from "../media/sfx";
import { setPrefs, usePrefs } from "../media/prefs";
import VoyageTrack from "../components/VoyageTrack";
import PlayerList from "../components/PlayerList";
import Seal, { Rosette } from "../components/Seal";
import { Pill } from "../components/ui";
import { ROLE_FACTION } from "../../shared/rules";
import {
  CHAPTER_STORY,
  FACTION_SHORT,
  GAME_NAME,
  GAME_NAME_BN,
  PLACES,
  ROLE_NAME,
  TERMS,
  WIN_TITLE,
} from "../../shared/theme";
import type { PlayerView, ServerMessage } from "../../shared/types";

/** Watches the room as a shared screen: public information only, plus all the sound and drama. */
function useTable(code: string) {
  const [view, setView] = useState<PlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const ws = new PartySocket({ host: window.location.host, party: "room", room: code });
    ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "watch" })));
    ws.addEventListener("message", (e: MessageEvent) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.type === "view") setView(msg.view);
      else if (msg.type === "error" && msg.fatal) {
        setError(msg.message);
        ws.close();
      }
    });
    return () => ws.close();
  }, [code]);
  return { view, error };
}

export default function Table({ code }: { code: string }) {
  const [started, setStarted] = useState(false);
  const { view, error } = useTable(code);
  const prefs = usePrefs();
  const joinUrl = `${window.location.host}/r/${code}`;

  if (error) {
    return <main className="flex min-h-dvh items-center justify-center text-[17px] text-muted">{error}</main>;
  }

  // Browsers need a tap before they play sound.
  if (!started) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <Rosette size={88} className="text-gold" />
        <div>
          <p className="font-bangla text-[48px] leading-tight">{GAME_NAME_BN}</p>
          <p className="font-display text-[22px] tracking-[0.18em] text-gold uppercase">Table screen · {code}</p>
        </div>
        <p className="max-w-md text-[16px] text-muted">
          Put this on a TV or laptop everyone can see. It shows the map and plays the music and scenes. Characters stay on each phone.
        </p>
        <button
          onClick={() => {
            unlockAudio();
            setPrefs({ sound: true });
            setStarted(true);
          }}
          className="h-14 rounded-full bg-ink px-8 text-[17px] font-semibold text-white"
        >
          Start the table screen
        </button>
      </main>
    );
  }

  if (!view) return <main className="flex min-h-dvh items-center justify-center text-muted">Connecting to {code}…</main>;
  const nameOf = (id: string | null | undefined) => view.players.find((p) => p.id === id)?.name ?? "Someone";
  const off = !view.settings.tableScreen;

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-5 px-6 py-5">
      <header className="flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <span className="font-bangla text-[28px]">{GAME_NAME_BN}</span>
          <span className="font-display text-[22px] tracking-[0.14em] text-gold uppercase">{GAME_NAME}</span>
        </div>
        <div className="flex items-center gap-3 text-[15px] text-muted">
          <span>
            Join at <span className="font-semibold text-ink">{joinUrl}</span>
          </span>
          <button
            onClick={() => setPrefs({ sound: !prefs.sound })}
            className="h-9 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold text-ink"
          >
            {prefs.sound ? "Sound on" : "Sound off"}
          </button>
        </div>
      </header>

      {off && (
        <p className="rounded-xl bg-gold-soft px-4 py-2 text-center text-[14px] text-gold">
          The host hasn't turned on "Table screen", so phones will also play sound.
        </p>
      )}

      {view.phase === "intro" && <Intro view={view} big />}

      {view.phase === "lobby" ? (
        <Lobby view={view} code={code} joinUrl={joinUrl} />
      ) : (
        <div className="grid flex-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="flex flex-col gap-4">
            <VoyageTrack view={view} />
            {view.phase === "propose" && (
              <div className="rounded-2xl border border-gold/40 bg-gold-soft/60 px-6 py-5">
                <p className="text-[13px] font-semibold tracking-[0.16em] text-gold uppercase">
                  {TERMS.round} {view.voyage + 1} · {PLACES[view.voyage]}
                </p>
                <p className="font-display mt-1 text-[28px] leading-snug">{CHAPTER_STORY[view.voyage]}</p>
              </div>
            )}
            <Status view={view} nameOf={nameOf} />
          </div>
          <div>{view.phase === "over" ? <Roles view={view} /> : <PlayerList view={view} />}</div>
        </div>
      )}

      <Stage view={view} nameOf={nameOf} />
    </div>
  );
}

function Lobby({ view, code, joinUrl }: { view: PlayerView; code: string; joinUrl: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="text-[18px] text-muted">On your phone, open</p>
      <p className="font-display text-[44px] leading-none">{joinUrl}</p>
      <p className="text-[18px] text-muted">or enter the code</p>
      <p className="text-[96px] leading-none font-bold tracking-[0.2em] pl-[0.2em]">{code}</p>
      <div className="mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
        {view.players.map((p) => (
          <span key={p.id} className="rounded-full border border-line bg-surface px-4 py-2 text-[17px] font-medium">
            {p.name}
          </span>
        ))}
      </div>
      <p className="text-[15px] text-muted">{view.players.length} of 10 players · 5 needed to start</p>
    </div>
  );
}

function Status({ view, nameOf }: { view: PlayerView; nameOf: (id: string | null | undefined) => string }) {
  let text = "";
  if (view.phase === "intro") text = "The narrator explains the rules…";
  else if (view.phase === "reveal") text = `Everyone is reading their character in secret · ${view.ready.length} of ${view.players.length} ready`;
  else if (view.phase === "propose") text = `${nameOf(view.captainId)} is choosing a ${TERMS.team.toLowerCase()} of ${view.voyages[view.voyage].crewSize}.`;
  else if (view.phase === "vote") text = `Vote on ${view.pending?.crew.map(nameOf).join(", ")} · ${view.pending?.voted.length} of ${view.players.length} voted`;
  else if (view.phase === "voyage") text = `The ${TERMS.team.toLowerCase()} is choosing in secret…`;
  else if (view.phase === "spyglass") text = `${nameOf(view.spyglass.holder)} is using the ${TERMS.spy}.`;
  else if (view.phase === "guess") text = `${ROLE_NAME.ringleader} is choosing who to name…`;
  else if (view.phase === "over" && view.winner) text = WIN_TITLE[view.winner];
  return <p className="font-display px-1 text-[26px] leading-snug">{text}</p>;
}

function Roles({ view }: { view: PlayerView }) {
  const roles = view.roles ?? {};
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {view.players.map((p) => {
        const r = roles[p.id];
        if (!r) return null;
        const f = ROLE_FACTION[r];
        return (
          <li key={p.id} className="flex items-center gap-3 px-4 py-3">
            <Seal role={r} size={40} title={false} />
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-semibold">{p.name}</p>
              <p className="text-[14px] text-muted">{ROLE_NAME[r]}</p>
            </div>
            <Pill tone={f}>{FACTION_SHORT[f]}</Pill>
          </li>
        );
      })}
    </ul>
  );
}

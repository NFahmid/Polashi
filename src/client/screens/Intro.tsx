import { useEffect, useMemo, useState } from "react";
import Scene from "../media/Scene";
import Seal from "../components/Seal";
import { briefing, BRIEF_ROLE } from "../media/narration";
import { preloadVoice, readingMs, speak, stopSpeaking } from "../media/voice";
import { ROLE_FACTION } from "../../shared/rules";
import { FACTION_NAME, ROLE_NAME } from "../../shared/theme";
import type { Action, PlayerView, Role } from "../../shared/types";

/**
 * The spoken rules, shown before anyone sees their character.
 * Every screen shows the same subtitles; only screens that are not "quiet" play the voice.
 * When the last line ends, the host's device deals the characters.
 */
export default function Intro({
  view,
  send,
  quiet = false,
  big = false,
}: {
  view: PlayerView;
  send?: (a: Action) => void;
  /** Subtitles only, no voice (a phone while the table screen plays). */
  quiet?: boolean;
  /** Table-screen layout. */
  big?: boolean;
}) {
  const lines = useMemo(() => briefing(view.inPlay), [view.inPlay]);
  const [i, setI] = useState(0);
  const isHost = view.me === view.hostId;
  const deal = () => send?.({ type: "deal" });
  const votes = view.skipVotes.length;
  const needed = Math.floor(view.players.length / 2) + 1;
  const voted = view.skipVotes.includes(view.me);

  useEffect(() => {
    if (!quiet) preloadVoice(lines);
    return stopSpeaking;
  }, [lines, quiet]);

  useEffect(() => {
    if (i >= lines.length) {
      if (isHost) deal();
      return;
    }
    let live = true;
    const next = () => live && setI((n) => n + 1);
    if (quiet) {
      const t = setTimeout(next, readingMs(lines[i]));
      return () => {
        live = false;
        clearTimeout(t);
      };
    }
    // A short breath between lines.
    void speak(lines[i]).then(() => setTimeout(next, 450));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, lines, quiet]);

  const line = lines[Math.min(i, lines.length - 1)];
  const role = (Object.keys(BRIEF_ROLE) as Role[]).find((r) => BRIEF_ROLE[r].id === line.id);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-end overflow-hidden px-6 pb-[max(28px,env(safe-area-inset-bottom))] text-center text-white">
      <Scene id="intro-court" />
      <div className={`relative w-full ${big ? "max-w-3xl" : "max-w-md"} [text-shadow:0_2px_12px_rgba(0,0,0,0.75)]`}>
        <p className="text-[12px] font-semibold tracking-[0.18em] text-gold uppercase">Before the deal · the rules</p>

        <div key={line.id} className="mt-4 flex min-h-[220px] animate-rise flex-col items-center justify-end">
          {role && (
            <div className="mb-4 flex flex-col items-center gap-2">
              <Seal role={role} size={big ? 120 : 84} title={false} />
              <p className={`font-display ${big ? "text-[34px]" : "text-[26px]"} leading-none`}>{ROLE_NAME[role]}</p>
              <p className={`text-[12px] font-semibold tracking-[0.14em] uppercase ${ROLE_FACTION[role] === "fleet" ? "text-[#8fd6ad]" : "text-[#f2a19b]"}`}>
                {FACTION_NAME[ROLE_FACTION[role]]}
              </p>
            </div>
          )}
          <p className={`${big ? "text-[26px]" : "text-[18px]"} leading-snug text-white/90`}>{line.text}</p>
        </div>

        <div className="mt-6 flex justify-center gap-1.5" aria-hidden>
          {lines.map((l, n) => (
            <span key={l.id} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-gold" : n < i ? "w-1.5 bg-white/60" : "w-1.5 bg-white/20"}`} />
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center gap-2">
          {send && isHost && (
            <button onClick={deal} className="h-12 rounded-full bg-white px-6 text-[15px] font-semibold text-ink">
              Skip and deal characters
            </button>
          )}
          {send && !isHost && (
            <button
              onClick={() => send({ type: "skipIntro" })}
              aria-pressed={voted}
              className={`h-12 rounded-full px-6 text-[15px] font-semibold ${voted ? "bg-gold text-ink" : "border border-white/40 bg-white/10 text-white"}`}
            >
              {voted ? "Voted to skip · tap to undo" : "Vote to skip"}
            </button>
          )}
          <p className="text-[13px] text-white/60">
            {votes > 0
              ? `${votes} of ${needed} votes to skip`
              : isHost && send
                ? "The other players can also vote to skip."
                : `More than half the table (${needed} of ${view.players.length}) can vote to skip.`}
          </p>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { deriveCues, type Cue } from "./cues";
import { play, type Sfx } from "./sfx";
import Scene, { CHAPTER_SCENES, preloadScenes, type SceneId } from "./Scene";
import { usePrefs } from "./prefs";
import { CHAPTER_LINE, END_LINE, FINAL_GUESS_LINE, RESULT_LINE, VOTE_LINE, type Line } from "./narration";
import { preloadVoice, readingMs, speakAt, stopSpeaking } from "./voice";
import { Rosette } from "../components/Seal";
import type { PlayerView } from "../../shared/types";
import {
  CARD_NAME,
  CHAPTER_STORY,
  GAME_START_LINE,
  PLACES,
  ROLE_NAME,
  TERMS,
  WIN_TITLE,
} from "../../shared/theme";

/** Timing for each moment, in ms. Sounds and CSS delays share these numbers. */
const VOTE_LEAD = 1100;
const VOTE_STEP = 280;
const CARD_LEAD = 900;
const CARD_STEP = 520;
const LAST_CARD_PAUSE = 900;

interface Timed {
  at: number;
  sfx: Sfx;
}

function plan(cue: Cue, playerCount: number): { duration: number; sounds: Timed[] } {
  switch (cue.type) {
    case "gameStart":
      // Silent: characters are being revealed.
      return { duration: 4200, sounds: [] };
    case "chapterStart":
      return {
        duration: 6800,
        sounds: cue.chapter === 3 ? [{ at: 0, sfx: "drum" }, { at: 450, sfx: "drum" }, { at: 900, sfx: "drum" }] : [{ at: 0, sfx: "drum" }],
      };
    case "voteResult": {
      const n = Object.keys(cue.votes).length || playerCount;
      const flips = Array.from({ length: n }, (_, i) => ({ at: VOTE_LEAD + i * VOTE_STEP, sfx: "flip" as Sfx }));
      const end = VOTE_LEAD + n * VOTE_STEP + 250;
      return { duration: end + 1900, sounds: [...flips, { at: end, sfx: cue.approved ? "approve" : "reject" }] };
    }
    case "chapterResult": {
      const cards = cardOrder(cue);
      const times = cardTimes(cards.length);
      const flips = cards.map((c, i) => ({ at: times[i], sfx: (c === "scuttle" ? "betrayal" : "flip") as Sfx }));
      const end = times[times.length - 1] + 700;
      return { duration: end + 2300, sounds: [...flips, { at: end, sfx: cue.winner === "fleet" ? "success" : "drum" }] };
    }
    case "spyCheck":
      return { duration: 2600, sounds: [{ at: 0, sfx: "tick" }, { at: 160, sfx: "tick" }] };
    case "finalGuess":
      return { duration: 4800, sounds: [0, 1100, 2200, 3300].map((at) => ({ at, sfx: "heartbeat" as Sfx })) };
    case "gameOver": {
      if (cue.reason === "voyages") return { duration: 3600, sounds: [{ at: 300, sfx: cue.winner === "fleet" ? "win" : "lose" }] };
      return {
        duration: 6200,
        sounds: [
          { at: 0, sfx: "heartbeat" },
          { at: 1000, sfx: "heartbeat" },
          { at: 2100, sfx: "drum" },
          { at: 3600, sfx: cue.winner === "fleet" ? "win" : "betrayal" },
        ],
      };
    }
  }
}

/** The narrator's line for a moment, and when it starts (ms). */
function voiceFor(cue: Cue, playerCount: number): { line: Line; at: number } | null {
  switch (cue.type) {
    case "chapterStart":
      return { line: CHAPTER_LINE[cue.chapter], at: 700 };
    case "voteResult": {
      const n = Object.keys(cue.votes).length || playerCount;
      return { line: cue.approved ? VOTE_LINE.approved : VOTE_LINE.rejected, at: VOTE_LINE_AT(n) };
    }
    case "chapterResult": {
      const times = cardTimes(cardOrder(cue).length);
      return { line: RESULT_LINE[cue.winner], at: times[times.length - 1] + 700 };
    }
    case "finalGuess":
      return { line: FINAL_GUESS_LINE, at: 400 };
    case "gameOver":
      return { line: END_LINE[cue.winner], at: cue.reason === "voyages" ? 300 : 3600 };
    default:
      return null;
  }
}

const VOTE_LINE_AT = (n: number) => VOTE_LEAD + n * VOTE_STEP + 250;

/** The still behind each moment, if any. */
function sceneFor(cue: Cue): SceneId | null {
  switch (cue.type) {
    case "gameStart":
      return "intro-court";
    case "chapterStart":
      return CHAPTER_SCENES[cue.chapter] ?? null;
    case "finalGuess":
      return "final-guess";
    case "gameOver":
      return cue.winner === "fleet" ? "end-nawab" : "end-company";
    default:
      return null;
  }
}

/** Successes first, Betrayals last, so the tension builds. */
function cardOrder(cue: Extract<Cue, { type: "chapterResult" }>) {
  return [...Array<"sail">(cue.sails).fill("sail"), ...Array<"scuttle">(cue.scuttles).fill("scuttle")];
}

function cardTimes(n: number) {
  return Array.from({ length: n }, (_, i) => CARD_LEAD + i * CARD_STEP + (i === n - 1 && n > 1 ? LAST_CARD_PAUSE : 0));
}

/**
 * Plays a short full-screen moment for each public game event.
 * Every player sees and hears the same thing; tap to skip.
 */
export default function Stage({
  view,
  nameOf,
  quiet = false,
}: {
  view: PlayerView;
  nameOf: (id: string | null | undefined) => string;
  /** A table screen is playing the show: no sound here, and only a small banner. */
  quiet?: boolean;
}) {
  const prev = useRef<PlayerView | null>(null);
  const [queue, setQueue] = useState<{ id: number; cue: Cue }[]>([]);
  const nextId = useRef(1);
  const prefs = usePrefs();

  useEffect(() => {
    if (prefs.video) preloadScenes();
  }, [prefs.video]);

  const narrate = view.settings.narration && !quiet;
  useEffect(() => {
    if (narrate) preloadVoice([...CHAPTER_LINE, ...Object.values(VOTE_LINE), ...Object.values(RESULT_LINE), FINAL_GUESS_LINE, ...Object.values(END_LINE)]);
  }, [narrate]);

  useEffect(() => {
    const cues = deriveCues(prev.current, view);
    prev.current = view;
    // Keep only the latest few, so a burst of fast moves never builds a long backlog.
    const shown = cues.filter((c) => !(c.type === "gameStart" && c.afterBriefing));
    if (shown.length) setQueue((q) => [...q, ...shown.map((cue) => ({ id: nextId.current++, cue }))].slice(-4));
  }, [view]);

  const current = queue[0];
  const skip = () => setQueue((q) => q.slice(1));
  /** A tap skips the moment and silences the narrator too. */
  const tapSkip = () => {
    stopSpeaking();
    skip();
  };

  useEffect(() => {
    if (!current) return;
    const { duration, sounds } = plan(current.cue, view.players.length);
    const timers = quiet ? [] : sounds.map((s) => setTimeout(() => play(s.sfx), s.at));
    const voice = narrate ? voiceFor(current.cue, view.players.length) : null;
    const cancelVoice = voice ? speakAt(voice.line, voice.at) : null;
    // Hold the moment until the narrator has finished.
    const hold = voice ? Math.max(duration, voice.at + readingMs(voice.line) + 600) : duration;
    timers.push(setTimeout(skip, quiet ? 2600 : hold));
    return () => {
      timers.forEach(clearTimeout);
      cancelVoice?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  if (!current) return null;
  if (quiet) {
    return (
      <div
        key={current.id}
        onClick={tapSkip}
        className="fixed inset-x-0 top-16 z-50 flex animate-rise justify-center px-4"
        aria-live="polite"
      >
        <p className="max-w-md rounded-full bg-ink px-4 py-2.5 text-center text-[14px] font-medium text-white shadow-lg">
          {banner(current.cue, nameOf)}
        </p>
      </div>
    );
  }
  const scene = prefs.video ? sceneFor(current.cue) : null;
  return (
    <div
      key={current.id}
      onClick={tapSkip}
      role="dialog"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex animate-fade flex-col items-center px-6 text-center text-white ${
        scene ? "justify-end bg-[#120d09] pb-[max(64px,calc(env(safe-area-inset-bottom)+48px))]" : "justify-center bg-[#1a130d]/93 backdrop-blur-sm"
      }`}
    >
      {scene ? (
        <Scene id={scene} />
      ) : (
        <Rosette size={420} className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-gold/[0.07]" />
      )}
      <div className="relative w-full max-w-xl [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]">
        <MomentBody cue={current.cue} view={view} nameOf={nameOf} hasScene={!!scene} />
      </div>
      <p className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] text-[12px] text-white/40">Tap to skip</p>
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[12px] font-semibold tracking-[0.18em] text-gold uppercase">{children}</p>;
}

function Title({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`font-display mt-2 text-[40px] leading-[1.05] ${className}`}>{children}</h2>;
}

function MomentBody({
  cue,
  view,
  nameOf,
  hasScene,
}: {
  cue: Cue;
  view: PlayerView;
  nameOf: (id: string | null | undefined) => string;
  hasScene: boolean;
}) {
  switch (cue.type) {
    case "gameStart":
      return (
        <div className="animate-rise">
          <Eyebrow>Polashi · 1757</Eyebrow>
          <Title>The game begins</Title>
          <p className="mt-4 text-[16px] leading-relaxed text-white/75">{GAME_START_LINE}</p>
        </div>
      );

    case "chapterStart":
      return (
        <div>
          {cue.chapter === 3 && !hasScene && <Rain />}
          <div className="animate-rise">
            <Eyebrow>
              {TERMS.round} {cue.chapter + 1} of 5
            </Eyebrow>
            <Title>{PLACES[cue.chapter]}</Title>
          </div>
          <p
            className="mt-5 animate-rise text-[16px] leading-relaxed text-white/75 [animation-delay:500ms] [animation-fill-mode:backwards]"
          >
            {CHAPTER_STORY[cue.chapter]}
          </p>
        </div>
      );

    case "voteResult": {
      const ids = view.players.map((p) => p.id).filter((id) => id in cue.votes);
      const yes = Object.values(cue.votes).filter(Boolean).length;
      const no = ids.length - yes;
      const end = VOTE_LEAD + ids.length * VOTE_STEP + 250;
      return (
        <div>
          <Eyebrow>The vote</Eyebrow>
          <p className="mt-2 text-[15px] text-white/70">
            {nameOf(cue.captain)} proposed {cue.crew.map(nameOf).join(", ")}
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-2 text-left">
            {ids.map((id, i) => (
              <li key={id} className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2">
                <span
                  className={`flex h-6 w-6 shrink-0 animate-flip items-center justify-center rounded-full text-[12px] font-bold [animation-fill-mode:backwards] ${
                    cue.votes[id] ? "bg-fleet" : "bg-mutiny"
                  }`}
                  style={{ animationDelay: `${VOTE_LEAD + i * VOTE_STEP}ms` }}
                >
                  {cue.votes[id] ? "✓" : "✕"}
                </span>
                <span className="truncate text-[14px] font-medium">{nameOf(id)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 animate-pop [animation-fill-mode:backwards]" style={{ animationDelay: `${end}ms` }}>
            <Title className={cue.approved ? "text-[#7fd4a3]" : "text-[#f08a84]"}>
              {cue.approved ? "Approved" : "Rejected"}
            </Title>
            <p className="mt-1 text-[15px] text-white/70">
              {yes} for, {no} against
              {!cue.approved && ` · the captaincy passes on`}
            </p>
          </div>
        </div>
      );
    }

    case "chapterResult": {
      const cards = cardOrder(cue);
      const times = cardTimes(cards.length);
      const end = times[times.length - 1] + 700;
      const lost = cue.winner === "mutiny";
      return (
        <div>
          {lost && (
            <div
              className="pointer-events-none fixed inset-0 animate-[flash_900ms_ease-out_backwards] bg-mutiny/40"
              style={{ animationDelay: `${times[cards.indexOf("scuttle")]}ms` }}
            />
          )}
          <Eyebrow>
            {TERMS.round} {cue.chapter + 1} · {PLACES[cue.chapter]}
          </Eyebrow>
          <p className="mt-2 text-[15px] text-white/70">The cards are shuffled and turned over…</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {cards.map((c, i) => (
              <div key={i} className="relative h-24 w-16">
                <div className="absolute inset-0 flex items-center justify-center rounded-lg border border-gold/50 bg-ink">
                  <Rosette size={40} className="text-gold/60" />
                </div>
                <div
                  className={`absolute inset-0 flex animate-flip flex-col items-center justify-center gap-1 rounded-lg border-2 border-gold/80 [animation-fill-mode:backwards] ${
                    c === "sail" ? "bg-fleet" : "bg-mutiny"
                  }`}
                  style={{ animationDelay: `${times[i]}ms` }}
                >
                  <span className="text-[22px] leading-none">{c === "sail" ? "✓" : "✕"}</span>
                  <span className="text-[9px] font-bold tracking-wide uppercase">{CARD_NAME[c]}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 animate-pop [animation-fill-mode:backwards]" style={{ animationDelay: `${end}ms` }}>
            <Title className={lost ? "text-[#f08a84]" : "text-[#7fd4a3]"}>{WIN_TITLE[cue.winner]}</Title>
            <p className="mt-1 text-[15px] text-white/70">
              {cue.sails} {CARD_NAME.sail}, {cue.scuttles} {CARD_NAME.scuttle}
            </p>
          </div>
        </div>
      );
    }

    case "spyCheck":
      return (
        <div className="animate-rise">
          <Eyebrow>{TERMS.spy}</Eyebrow>
          <Title>A secret is learned</Title>
          <p className="mt-4 text-[16px] text-white/75">
            {nameOf(cue.by)} looked into {nameOf(cue.target)}'s loyalty.
          </p>
        </div>
      );

    case "finalGuess":
      return (
        <div className="animate-rise">
          {!hasScene && (
            <span className="mx-auto mb-6 block h-24 w-24 animate-[heartbeat_1.1s_ease-in-out_infinite] rounded-full bg-mutiny/70 blur-xl" />
          )}
          <Eyebrow>Three chapters to the Nawabs</Eyebrow>
          <Title>But it's not over</Title>
          <p className="mt-4 text-[16px] leading-relaxed text-white/75">
            {ROLE_NAME.ringleader} has one chance to find {ROLE_NAME.navigator}. Name the right player, and the Company wins.
          </p>
        </div>
      );

    case "gameOver": {
      if (cue.reason === "voyages") {
        return (
          <div className="animate-pop">
            <Eyebrow>Three chapters</Eyebrow>
            <Title className={cue.winner === "fleet" ? "text-[#7fd4a3]" : "text-[#f08a84]"}>{WIN_TITLE[cue.winner]}</Title>
          </div>
        );
      }
      const right = cue.reason === "guessRight";
      return (
        <div>
          <Eyebrow>{ROLE_NAME.ringleader} names…</Eyebrow>
          <Title className="animate-pop [animation-delay:2100ms] [animation-fill-mode:backwards]">{nameOf(cue.guess)}</Title>
          <div className="mt-6 animate-pop [animation-delay:3600ms] [animation-fill-mode:backwards]">
            <p className="text-[18px] text-white/85">
              {right ? `…who was ${ROLE_NAME.navigator}.` : `…not ${ROLE_NAME.navigator}.`}
            </p>
            <Title className={right ? "text-[#f08a84]" : "text-[#7fd4a3]"}>{WIN_TITLE[cue.winner]}</Title>
          </div>
        </div>
      );
    }
  }
}

/** Monsoon rain for Polashi. */
function Rain() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          className="absolute top-[-10%] h-10 w-px animate-[rain_700ms_linear_infinite] bg-white/25"
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 700}ms` }}
        />
      ))}
    </div>
  );
}

/** One-line version of a moment, for phones while the table screen plays the show. */
function banner(cue: Cue, nameOf: (id: string | null | undefined) => string): string {
  switch (cue.type) {
    case "gameStart":
      return "The game begins. Look at your character in secret.";
    case "chapterStart":
      return `${TERMS.round} ${cue.chapter + 1}: ${PLACES[cue.chapter]}`;
    case "voteResult": {
      const yes = Object.values(cue.votes).filter(Boolean).length;
      return `${cue.approved ? "Approved" : "Rejected"}, ${yes}–${Object.keys(cue.votes).length - yes}`;
    }
    case "chapterResult":
      return `${WIN_TITLE[cue.winner]} ${TERMS.round.toLowerCase()} ${cue.chapter + 1} · ${cue.sails} ${CARD_NAME.sail}, ${cue.scuttles} ${CARD_NAME.scuttle}`;
    case "spyCheck":
      return `${nameOf(cue.by)} used the ${TERMS.spy} on ${nameOf(cue.target)}`;
    case "finalGuess":
      return `${ROLE_NAME.ringleader} must now find ${ROLE_NAME.navigator}`;
    case "gameOver":
      return WIN_TITLE[cue.winner];
  }
}

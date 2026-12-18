import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Lobby from "./Lobby";
import RoleCard from "../components/RoleCard";
import VoyageTrack from "../components/VoyageTrack";
import Seal, { Rosette } from "../components/Seal";
import { DEFAULT_SETTINGS } from "../../shared/rules";
import type { Faction, PlayerView, Role, VoyageRecord } from "../../shared/types";

/**
 * Dev only (/dev/brag): the launch video, drawn at 1920×1080.
 * Every frame is a pure function of `t` (seconds), set with window.__setTime(t).
 * All CSS animations are switched off; motion comes only from `t`.
 * Paintings are public-domain period works (see brag-output/work/img/CREDITS.txt).
 */

const W = 1920;
const H = 1080;
const BEAT = 0.5;
const IMG = (n: string) => `/brag-output/work/img/${n}.jpg`;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t: number, t0: number, d: number) => 1 - Math.pow(1 - clamp((t - t0) / d), 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Fade/slide in at `at`, out just before `out`. */
function enter(t: number, at: number, out?: number, dy = 28): CSSProperties {
  const a = ease(t, at, 0.45);
  const o = out === undefined ? 1 : 1 - ease(t, out - 0.25, 0.25);
  return { opacity: a * o, transform: `translateY(${(1 - a) * dy}px)` };
}

const NAMES = ["Anika", "Rafi", "Tanvir", "Mitu", "Sabbir", "Nadia"];
const players = NAMES.map((name, i) => ({ id: `p${i}`, name, connected: true }));
const nameOf = (id: string | null | undefined) => players.find((p) => p.id === id)?.name ?? "Someone";
const noop = () => {};

function mockView(over: Partial<PlayerView>): PlayerView {
  return {
    code: "KMRB",
    me: "p0",
    hostId: "p0",
    players,
    settings: { ...DEFAULT_SETTINGS, narration: true },
    phase: "lobby",
    myRole: null,
    myFaction: null,
    intel: [],
    ready: [],
    skipVotes: [],
    voyage: 0,
    captainId: null,
    voyages: [],
    pending: null,
    played: [],
    myCard: null,
    spyglass: { holder: null, previous: [], checks: [] },
    guess: null,
    winner: null,
    winReason: null,
    deadline: null,
    roles: null,
    tableOnline: false,
    inPlay: [],
    ...over,
  } as PlayerView;
}

/** A painting filling the frame, with a slow move from one framing to another. */
function Painting({
  src,
  t,
  t0,
  dur,
  from = [1.05, 50, 50],
  to = [1.15, 50, 50],
  dim = 0.45,
  fit = "cover",
}: {
  src: string;
  t: number;
  t0: number;
  dur: number;
  /** [scale, focusX%, focusY%] */
  from?: [number, number, number];
  to?: [number, number, number];
  dim?: number;
  fit?: "cover" | "contain";
}) {
  const k = clamp((t - t0) / dur);
  const s = lerp(from[0], to[0], k);
  const fx = lerp(from[1], to[1], k);
  const fy = lerp(from[2], to[2], k);
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1a130d]">
      <img
        src={src}
        alt=""
        className="absolute inset-0 h-full w-full"
        style={{ objectFit: fit, transform: `scale(${s})`, transformOrigin: `${fx}% ${fy}%` }}
      />
      <div className="absolute inset-0" style={{ background: `rgba(16,11,6,${dim})` }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(16,11,6,0.75)_100%)]" />
    </div>
  );
}

/** A gilt-framed painting, like a museum label. */
function Framed({ src, w, h, label, sub, tone, style }: { src: string; w: number; h: number; label: string; sub: string; tone: Faction; style?: CSSProperties }) {
  return (
    <div className="flex flex-col items-center" style={style}>
      <div className="rounded-[6px] border-[10px] border-[#8a6a2e] bg-[#5b4320] p-[6px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <img src={src} alt="" className="block object-cover" style={{ width: w, height: h }} />
      </div>
      <p className={`mt-6 rounded-full px-6 py-2 text-[26px] font-semibold tracking-[0.12em] text-white uppercase ${tone === "fleet" ? "bg-fleet" : "bg-mutiny"}`}>{label}</p>
      <p className="mt-3 text-[30px] text-white/80">{sub}</p>
    </div>
  );
}

/** Numbered step title, top-left. */
function Step({ n, children, t, at, out, dark = true }: { n: number; children: ReactNode; t: number; at: number; out: number; dark?: boolean }) {
  return (
    <div className="absolute top-[90px] left-[130px] flex items-center gap-7" style={enter(t, at, out)}>
      <span className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-gold text-[54px] font-bold text-ink">{n}</span>
      <p className={`font-display text-[74px] leading-none ${dark ? "text-white" : "text-ink"}`}>{children}</p>
    </div>
  );
}

/** A fingertip that arrives, presses at `at` and leaves a ripple. */
function Tap({ x, y, t, at }: { x: number; y: number; t: number; at: number }) {
  const d = t - at;
  if (d < -0.45 || d > 0.6) return null;
  const arrive = ease(t, at - 0.45, 0.35);
  const press = d >= 0 && d < 0.12 ? 0.85 : 1;
  const ripple = d >= 0 ? clamp(d / 0.5) : 0;
  return (
    <div className="pointer-events-none absolute" style={{ left: x, top: y, opacity: arrive * (d > 0.4 ? 1 - (d - 0.4) / 0.2 : 1) }}>
      {d >= 0 && (
        <span
          className="absolute rounded-full border-4 border-gold"
          style={{ width: 160, height: 160, left: -80, top: -80, transform: `scale(${0.3 + ripple})`, opacity: 1 - ripple }}
        />
      )}
      <span
        className="absolute rounded-full bg-white/80 shadow-[0_6px_20px_rgba(0,0,0,0.35)] ring-4 ring-ink/30"
        style={{ width: 70, height: 70, left: -35, top: -35, transform: `translate(${(1 - arrive) * 60}px, ${(1 - arrive) * 80}px) scale(${press})` }}
      />
    </div>
  );
}

function Headline({ children, style, className = "" }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <p className={`font-display leading-[1.04] ${className}`} style={style}>
      {children}
    </p>
  );
}

function Caption({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute inset-x-0 bottom-[80px] flex justify-center" style={style}>
      <p className="rounded-full bg-[#1a130d]/80 px-10 py-4 text-[40px] text-white">{children}</p>
    </div>
  );
}

const voyage = (crewSize: number, winner: Faction | null): VoyageRecord => ({
  crewSize,
  scuttlesToFail: 1,
  proposals: [],
  crew: null,
  sails: null,
  scuttles: null,
  winner,
});

function Frame({ t }: { t: number }) {
  // ---- Hook 0–4.5: the 1757 battle plan.
  if (t < 4.5) {
    return (
      <>
        <Painting src={IMG("plan")} t={t} t0={0} dur={4.5} from={[1.02, 50, 50]} to={[1.35, 42, 45]} dim={0.3} />
        <div className="absolute inset-x-0 bottom-0 h-[560px] bg-gradient-to-t from-[#120c06]/95 via-[#120c06]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-[150px] text-center text-white [text-shadow:0_4px_30px_rgba(0,0,0,0.9)]">
          <Headline className="text-[110px]" style={enter(t, 0.2, 4.5)}>
            Bengal, 1757.
          </Headline>
          <Headline className="mt-3 text-[70px] text-[#f0d29a] italic" style={enter(t, 1.3, 4.5)}>
            The Nawab was betrayed by his own general.
          </Headline>
        </div>
      </>
    );
  }

  // ---- Reveal 4.5–8.
  if (t < 8) {
    const s = ease(t, 4.5, 0.7);
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink text-center">
        <Rosette size={1300} className="absolute text-gold/[0.06]" />
        <div style={{ transform: `rotate(${(t - 4.5) * 8}deg) scale(${0.6 + 0.4 * s})`, opacity: s }}>
          <Rosette size={140} className="text-gold" />
        </div>
        <p className="font-bangla mt-6 text-[150px] leading-none text-white" style={enter(t, 4.7, 8, 40)}>
          পলাশী
        </p>
        <p className="font-display mt-4 text-[54px] tracking-[0.3em] text-gold uppercase" style={enter(t, 5.0, 8)}>
          Polashi
        </p>
        <p className="mt-10 text-[44px] text-white/85" style={enter(t, 5.4, 8)}>
          Now it's a party game for your phones.
        </p>
      </div>
    );
  }

  // ---- 1 · Make a room 8–13.
  if (t < 13) {
    const joined = 1 + Math.floor(clamp((t - 9.75) / BEAT, 0, 5));
    const view = mockView({ players: players.slice(0, joined) });
    const phoneIn = ease(t, 8.0, 0.6);
    const toast = t >= 9.0 && t < 10.6;
    const PX = 1150, PY = 70, SC = 1.12;
    return (
      <div className="absolute inset-0 bg-bg">
        <Rosette size={900} className="absolute -bottom-72 -left-60 text-gold/[0.07]" />
        <Step n={1} t={t} at={8.1} out={13} dark={false}>
          Make a room
        </Step>
        <div className="absolute top-[330px] left-[150px] w-[860px] text-ink">
          <Headline className="text-[86px]" style={enter(t, 8.4, 13)}>
            Share the code.
          </Headline>
          <Headline className="text-[86px] text-gold italic" style={enter(t, 9.6, 13)}>
            Friends join by phone.
          </Headline>
          <p className="mt-8 text-[38px] text-muted" style={enter(t, 10.4, 13)}>
            No app. No login. 5 to 10 players.
          </p>
        </div>
        <div className="absolute" style={{ left: PX, top: PY + (1 - phoneIn) * 140, opacity: phoneIn * (1 - ease(t, 12.75, 0.25)), transform: `scale(${SC})`, transformOrigin: "top left" }}>
          <div className="overflow-hidden rounded-[56px] border-[14px] border-[#1d1610] bg-bg shadow-[0_40px_90px_-30px_rgba(43,33,24,0.65)]" style={{ width: 458, height: 860 }}>
            <div className="pointer-events-none w-[430px] pt-4">
              <Lobby view={view} send={noop} nameOf={nameOf} onLeave={noop} />
            </div>
            {toast && (
              <div className="absolute inset-x-0 bottom-24 flex justify-center">
                <span className="rounded-full bg-ink px-5 py-3 text-[16px] font-medium text-white shadow-lg">Invite link copied</span>
              </div>
            )}
          </div>
          <Tap x={229} y={190} t={t} at={9.0} />
        </div>
      </div>
    );
  }

  // ---- 2 · Get a secret side 13–18.5.
  if (t < 18.5) {
    const sides = t < 16;
    const flip = t - 16.75;
    const sx = flip > -0.2 && flip < 0.2 ? Math.abs(flip) / 0.2 : 1;
    const view = mockView({
      phase: "propose",
      myRole: "ringleader",
      myFaction: "mutiny",
      intel: [
        { playerId: "p3", tag: "mutiny" },
        { playerId: "p5", tag: "mutiny" },
      ],
    });
    return (
      <div className="absolute inset-0 bg-[#1a130d]">
        <Rosette size={1100} className="absolute -top-60 -right-60 text-gold/[0.05]" />
        <Step n={2} t={t} at={13.1} out={18.5}>
          Get a secret side
        </Step>
        {sides ? (
          <div className="absolute inset-x-0 top-[230px] flex justify-center gap-[120px]">
            <Framed src={IMG("court")} w={660} h={505} label="Nawab" sub="Most players are loyal." tone="fleet" style={enter(t, 13.4, 16, 40)} />
            <Framed src={IMG("clive")} w={400} h={505} label="East India Company" sub="A few are secret traitors." tone="mutiny" style={enter(t, 13.9, 16, 40)} />
          </div>
        ) : (
          <>
            <div className="absolute top-[360px] left-[150px] w-[720px] text-white">
              <Headline className="text-[86px]" style={enter(t, 16.1, 18.5)}>
                Only you see
              </Headline>
              <Headline className="text-[86px] text-[#f0d29a] italic" style={enter(t, 16.3, 18.5)}>
                your character.
              </Headline>
              <p className="mt-8 text-[36px] text-white/75" style={enter(t, 17.1, 18.5)}>
                Traitors know each other.
              </p>
            </div>
            <div className="absolute top-[190px] left-[1080px]" style={enter(t, 16.0, 18.5, 60)}>
              <div style={{ transform: `scaleX(${sx}) scale(1.55)`, transformOrigin: "center top" }}>
                <div className="w-[400px]">
                  <RoleCard key={flip >= 0 ? "front" : "back"} view={view} send={noop} nameOf={nameOf} defaultShown={flip >= 0} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // ---- 3 · Pick a team, everyone votes 18.5–24.
  if (t < 24) {
    const team = [1, 3]; // Rafi, Mitu
    const picked = (i: number) => (i === 1 && t >= 19.75) || (i === 3 && t >= 20.25);
    const votes = [true, true, false, true, true, false];
    const voteAt = (i: number) => 21.0 + i * 0.25;
    const result = t >= 22.75;
    return (
      <div className="absolute inset-0 bg-bg">
        <Rosette size={900} className="absolute -right-60 -bottom-72 text-gold/[0.07]" />
        <Step n={3} t={t} at={18.6} out={24} dark={false}>
          The captain picks a team. Everyone votes.
        </Step>
        <div className="absolute top-[300px] left-1/2 grid w-[1280px] -translate-x-1/2 grid-cols-3 gap-6">
          {players.map((p, i) => {
            const d = t - voteAt(i);
            const shown = d >= 0;
            const sx = d > -0.12 && d < 0.12 ? Math.abs(d) / 0.12 : 1;
            return (
              <div
                key={p.id}
                className={`relative flex h-[150px] items-center gap-5 rounded-3xl border-[3px] px-8 ${picked(i) ? "border-gold bg-gold-soft" : "border-line bg-surface"}`}
                style={enter(t, 18.8 + i * 0.06, 24, 30)}
              >
                <span className="flex h-[70px] w-[70px] items-center justify-center rounded-full bg-fill text-[32px] font-bold text-ink">{p.name[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[40px] font-semibold text-ink">{p.name}</p>
                  <p className="text-[24px] text-muted">{i === 0 ? "Captain" : picked(i) ? "On the team" : " "}</p>
                </div>
                <span
                  className={`flex h-[68px] w-[68px] items-center justify-center rounded-full text-[36px] font-bold text-white ${shown ? (votes[i] ? "bg-fleet" : "bg-mutiny") : "bg-fill"}`}
                  style={{ transform: `scaleX(${sx})` }}
                >
                  {shown ? (votes[i] ? "✓" : "✕") : ""}
                </span>
                {team.includes(i) && <Tap x={205} y={75} t={t} at={i === 1 ? 19.75 : 20.25} />}
              </div>
            );
          })}
        </div>
        <div className="absolute inset-x-0 top-[820px] text-center" style={enter(t, 22.75, 24)}>
          <Headline className={`text-[96px] ${result ? "text-fleet" : ""}`}>Approved · 4 for, 2 against</Headline>
        </div>
      </div>
    );
  }

  // ---- 4 · Play in secret 24–30.
  if (t < 30) {
    const flips = [25.5, 26.75];
    const cards = ["sail", "scuttle"] as const;
    const flash = t >= 26.75 ? clamp(1 - (t - 26.75) / 0.9) : 0;
    return (
      <div className="absolute inset-0 text-white">
        <Painting src={IMG("battle")} t={t} t0={24} dur={6} from={[1.05, 50, 40]} to={[1.18, 55, 45]} dim={0.78} />
        <div className="pointer-events-none absolute inset-0 bg-mutiny" style={{ opacity: flash * 0.45 }} />
        <Step n={4} t={t} at={24.1} out={30}>
          The team plays a card. In secret.
        </Step>
        <div className="absolute top-[300px] left-1/2 flex -translate-x-1/2 gap-14">
          {cards.map((c, i) => {
            const d = t - flips[i];
            const front = d >= 0;
            const sx = d > -0.15 && d < 0.15 ? Math.abs(d) / 0.15 : 1;
            return (
              <div key={i} className="relative h-[380px] w-[260px]" style={{ ...enter(t, 24.4 + i * 0.1, 30, 40), transform: `scaleX(${sx})` }}>
                {front ? (
                  <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl border-[4px] border-gold/80 ${c === "sail" ? "bg-fleet" : "bg-mutiny"}`}>
                    <span className="text-[120px] leading-none">{c === "sail" ? "✓" : "✕"}</span>
                    <span className="text-[30px] font-bold tracking-wide uppercase">{c === "sail" ? "Success" : "Betrayal"}</span>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center rounded-3xl border-[3px] border-gold/50 bg-ink">
                    <Rosette size={150} className="text-gold/60" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="absolute inset-x-0 top-[760px] text-center">
          <Headline className="text-[90px] text-[#f4a39d]" style={enter(t, 27.3, 30)}>
            One Betrayal loses the chapter.
          </Headline>
          <p className="mt-4 text-[38px] text-white/75" style={enter(t, 28.1, 30)}>
            Nobody knows who played it.
          </p>
        </div>
      </div>
    );
  }

  // ---- 5 · Win 3 of 5 chapters 30–35.
  if (t < 35) {
    const results: Faction[] = ["fleet", "mutiny", "fleet", "mutiny", "fleet"];
    const done = Math.floor(clamp((t - 30.5) / BEAT, 0, 5)) + (t >= 30.5 ? 1 : 0);
    const n = Math.min(done, 5);
    const voyages = results.map((r, i) => voyage([2, 3, 3, 4, 4][i], i < n ? r : null));
    const view = mockView({ phase: n >= 5 ? "over" : "propose", voyage: Math.min(n, 4), voyages, winner: n >= 5 ? "fleet" : null });
    return (
      <div className="absolute inset-0">
        <Painting src={IMG("map")} t={t} t0={30} dur={5} from={[1.6, 40, 55]} to={[1.9, 38, 58]} dim={0.55} />
        <Step n={5} t={t} at={30.1} out={35}>
          First side to win 3 of 5 chapters.
        </Step>
        <div className="absolute top-[290px] left-1/2 w-[440px] -translate-x-1/2" style={enter(t, 30.2, 35, 40)}>
          <div style={{ transform: "scale(2.1)", transformOrigin: "top center" }}>
            <VoyageTrack view={view} />
          </div>
        </div>
      </div>
    );
  }

  // ---- The twist 35–40.
  if (t < 40) {
    return (
      <>
        <Painting src={IMG("hayman")} t={t} t0={35} dur={5} from={[1.05, 50, 45]} to={[1.3, 58, 42]} dim={0.4} />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
        <div className="absolute top-[240px] left-[130px] w-[900px] text-white [text-shadow:0_4px_24px_rgba(0,0,0,0.8)]">
          <p className="text-[34px] font-semibold tracking-[0.2em] text-gold uppercase" style={enter(t, 35.1, 40)}>
            The twist
          </p>
          <Headline className="mt-4 text-[84px]" style={enter(t, 35.4, 40)}>
            Nawabs won? Mir Jafor gets one last guess.
          </Headline>
          <div className="mt-10 flex items-center gap-6" style={enter(t, 37.3, 40)}>
            <Seal role="ringleader" size={110} title={false} />
            <span className="text-[60px] text-gold">→</span>
            <Seal role="navigator" size={110} title={false} />
          </div>
          <Headline className="mt-8 text-[64px] text-[#f0d29a] italic" style={enter(t, 37.5, 40)}>
            Find Mir Madan. Steal the win.
          </Headline>
        </div>
        <p className="absolute right-[40px] bottom-[30px] text-[20px] text-white/60" style={enter(t, 35.3, 40, 0)}>
          Francis Hayman, c. 1760
        </p>
      </>
    );
  }

  // ---- Outro 40–45.
  const roles: Role[] = ["siraj", "navigator", "firstMate", "ringleader", "siren"];
  return (
    <>
      <Painting src={IMG("ship")} t={t} t0={40} dur={5} from={[1.04, 50, 50]} to={[1.12, 50, 50]} dim={0.72} />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white">
        <div className="flex gap-6">
          {roles.map((r, i) => (
            <div key={r} style={enter(t, 40.1 + i * 0.1, undefined, 30)}>
              <Seal role={r} size={110} title={false} />
            </div>
          ))}
        </div>
        <Headline className="mt-12 text-[140px]" style={enter(t, 40.5)}>
          Play Polashi
        </Headline>
        <p className="mt-4 text-[44px] text-white/85" style={enter(t, 40.8)}>
          Free · 5–10 friends · one phone each
        </p>
        <p className="mt-12 rounded-full bg-white px-10 py-5 text-[40px] font-semibold text-ink" style={enter(t, 41.1)}>
          polashi.pouulashi.workers.dev
        </p>
      </div>
      <p className="absolute inset-x-0 bottom-[28px] text-center text-[19px] text-white/50" style={enter(t, 41.5, undefined, 0)}>
        Period art: James Rennell (1776), Francis Hayman (c. 1760), Nathaniel Dance, Robert Dodd (1787) and others · public domain via Wikimedia Commons
      </p>
    </>
  );
}

const IMAGES = ["plan", "court", "clive", "battle", "map", "hayman", "ship"].map(IMG);

export default function BragVideo() {
  const [t, setT] = useState(() => Number(new URLSearchParams(location.search).get("t") ?? 0));

  useEffect(() => {
    const w = window as unknown as { __setTime: (t: number) => Promise<void>; __ready: Promise<void> };
    w.__ready = Promise.all([
      document.fonts.ready,
      ...IMAGES.map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => {});
      }),
    ]).then(() => {});
    w.__setTime = async (next: number) => {
      flushSync(() => setT(next));
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => (i.complete ? null : i.decode().catch(() => {}))));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    };
  }, []);

  return (
    <div className="fixed top-0 left-0 overflow-hidden bg-ink" style={{ width: W, height: H }}>
      <style>{`*,*::before,*::after{animation:none!important;transition:none!important} html,body{background:#2b2118!important;margin:0;overflow:hidden}`}</style>
      <Frame t={t} />
    </div>
  );
}

/**
 * Fill a room with bot players for testing.
 *
 *   npm run bots -- --room ABCD --n 4              # join a room you created in the browser
 *   npm run bots -- --room ABCD --n 6 --create --start --settings spyglass,firstMate
 *   npm run bots -- --host polashi.example.workers.dev --room ABCD --n 4
 *
 * Bots act after a short random delay: they approve most crews, and Company
 * scuttle about half the time. With --create the first bot creates the room;
 * with --start it also starts the game once everyone has joined.
 */
import PartySocket from "partysocket";
import type { Action, PlayerView, ServerMessage, Settings } from "../src/shared/types";

const args = process.argv.slice(2);
const opt = (name: string, fallback?: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const flag = (name: string) => args.includes(`--${name}`);
/** How long a host bot lets the spoken briefing run before dealing (ms). */
const introWait = Number(opt("intro-wait") ?? 1500);

const host = opt("host", "localhost:5173")!;
const room = opt("room")?.toUpperCase();
const count = Number(opt("n", "4"));
/** With --start, start once this many players (bots and people) are in. */
const startAt = Number(opt("start-at", String(count)));
const create = flag("create");
const autoStart = flag("start");
const delay = Number(opt("delay", "400"));
const settings = Object.fromEntries((opt("settings", "") ?? "").split(",").filter(Boolean).map((k) => [k, true])) as Partial<Settings>;

if (!room) {
  console.error("Usage: npm run bots -- --room ABCD [--n 4] [--create --start] [--host localhost:5173]");
  process.exit(1);
}

const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const shuffle = <T>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5);
let finished = 0;

function bot(i: number) {
  const name = `Bot ${i + 1}`;
  const playerId = `bot-${room}-${i}`;
  const ws = new PartySocket({ host, party: "room", room: room!, WebSocket: globalThis.WebSocket });
  let lastKey = "";
  let timer: ReturnType<typeof setTimeout> | null = null;

  const send = (a: Action) => ws.send(JSON.stringify(a));

  ws.addEventListener("open", () => {
    ws.send(JSON.stringify({ type: "join", playerId, name, create: create && i === 0 }));
  });

  ws.addEventListener("message", (e: MessageEvent) => {
    const msg = JSON.parse(String(e.data)) as ServerMessage;
    if (msg.type === "error") {
      console.log(`[${name}] ${msg.message}`);
      if (msg.fatal) ws.close();
      return;
    }
    if (msg.type !== "view") return;
    const v = msg.view;
    const key = JSON.stringify([v.phase, v.voyage, v.pending, v.played, v.ready, v.players.length, v.voyages.map((x) => x.proposals.length)]);
    if (key === lastKey) return;
    lastKey = key;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => act(v), delay + Math.random() * delay);
  });

  function act(v: PlayerView) {
    const others = v.players.filter((p) => p.id !== v.me).map((p) => p.id);
    switch (v.phase) {
      case "lobby":
        if (i === 0 && create && v.hostId === v.me) {
          if (Object.keys(settings).length && Object.entries(settings).some(([k, val]) => v.settings[k as keyof Settings] !== val)) {
            send({ type: "settings", settings });
          } else if (autoStart && v.players.length >= startAt) {
            send({ type: "start" });
          }
        }
        return;
      case "intro":
        // The host bot deals after --intro-wait ms (default 1.5 s); bots never vote to skip.
        if (v.hostId === v.me) setTimeout(() => send({ type: "deal" }), introWait);
        return;
      case "reveal":
        if (!v.ready.includes(v.me)) send({ type: "ready" });
        return;
      case "propose":
        if (v.captainId === v.me) {
          const size = v.voyages[v.voyage].crewSize;
          send({ type: "propose", crew: shuffle(v.players.map((p) => p.id)).slice(0, size) });
        }
        return;
      case "vote":
        if (v.pending && v.pending.myVote === null) send({ type: "vote", approve: Math.random() < 0.75 });
        return;
      case "voyage":
        if (v.voyages[v.voyage].crew?.includes(v.me) && !v.myCard) {
          send({ type: "play", card: v.myFaction === "mutiny" && Math.random() < 0.5 ? "scuttle" : "sail" });
        }
        return;
      case "spyglass":
        if (v.spyglass.holder === v.me) {
          send({ type: "spyglass", target: pick(others.filter((id) => !v.spyglass.previous.includes(id))) });
        }
        return;
      case "guess":
        if (v.myRole === "ringleader") {
          const known = new Set(v.intel.map((x) => x.playerId));
          send({ type: "guess", target: pick(others.filter((id) => !known.has(id))) });
        }
        return;
      case "over":
        if (i === 0) {
          const nameOf = (id: string | null) => v.players.find((p) => p.id === id)?.name ?? id;
          console.log(`\nGame over: ${v.winner} wins (${v.winReason})`);
          v.voyages.forEach((x, n) => x.winner && console.log(`  Voyage ${n + 1}: ${x.winner} · ${x.sails} sail / ${x.scuttles} scuttle · ${x.proposals.length} proposal(s)`));
          if (v.guess) console.log(`  Ringleader guessed ${nameOf(v.guess)}`);
          console.log(`  Roles: ${v.players.map((p) => `${p.name}=${v.roles?.[p.id]}`).join(", ")}`);
        }
        if (++finished === count && flag("exit")) setTimeout(() => process.exit(0), 200);
        return;
    }
  }
}

console.log(`Joining ${count} bots to room ${room} at ${host}…`);
// With --create, give the first bot time to create the room before the rest join.
for (let i = 0; i < count; i++) setTimeout(() => bot(i), i * 150 + (create && i > 0 ? 1500 : 0));

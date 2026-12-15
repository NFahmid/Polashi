import { Server, type Connection, type WSMessage } from "partyserver";
import { createRoom, join, reduce, setConnected } from "../shared/engine";
import { viewFor } from "../shared/view";
import type { ClientMessage, GameState, ServerMessage } from "../shared/types";

type Conn = Connection<{ playerId: string }>;

const IDLE_MS = 6 * 60 * 60 * 1000;

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** One Durable Object per room code. Holds the authoritative game state. */
export class Room extends Server<Env> {
  static options = { hibernate: true };

  game!: GameState;

  async onStart() {
    this.game = (await this.ctx.storage.get<GameState>("game")) ?? createRoom(this.name);
  }

  onMessage(conn: Conn, raw: WSMessage) {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw as ArrayBuffer));
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;

    if (msg.type === "join") return this.handleJoin(conn, msg);

    const playerId = conn.state?.playerId;
    if (!playerId) return send(conn, { type: "error", message: "Join the room first." });
    const next = reduce(this.game, playerId, msg, rand);
    if (typeof next === "string") return send(conn, { type: "error", message: next });
    this.commit(next);
  }

  onClose(conn: Conn) {
    const playerId = conn.state?.playerId;
    if (!playerId || this.connectionsFor(playerId, conn.id).length > 0) return;
    if (!this.game.players.some((p) => p.id === playerId)) return;
    this.commit(setConnected(this.game, playerId, false));
  }

  async onAlarm() {
    if ([...this.getConnections()].length > 0) {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
      return;
    }
    await this.ctx.storage.deleteAll();
    this.game = createRoom(this.name);
  }

  private handleJoin(conn: Conn, msg: Extract<ClientMessage, { type: "join" }>) {
    const empty = this.game.players.length === 0;
    if (msg.create && !empty) {
      return send(conn, { type: "error", message: "That code is in use.", fatal: "codeTaken" });
    }
    if (!msg.create && empty) {
      return send(conn, { type: "error", message: "No room with that code.", fatal: "noRoom" });
    }
    if (typeof msg.playerId !== "string" || msg.playerId.length > 64 || typeof msg.name !== "string") return;

    const r = join(this.game, msg.playerId, msg.name);
    if (typeof r === "string") return send(conn, { type: "error", message: r, fatal: "join" });

    // A seat has one live connection; the newest tab wins.
    for (const old of this.connectionsFor(r.playerId, conn.id)) {
      send(old, { type: "error", message: "You opened this game in another tab.", fatal: "replaced" });
      old.setState(null);
      old.close(4000, "replaced");
    }
    conn.setState({ playerId: r.playerId });
    send(conn, { type: "joined", playerId: r.playerId });
    this.commit(r.state);
  }

  private connectionsFor(playerId: string, exceptConnId?: string): Conn[] {
    return [...this.getConnections<{ playerId: string }>()].filter(
      (c) => c.state?.playerId === playerId && c.id !== exceptConnId,
    );
  }

  private commit(next: GameState) {
    this.game = next;
    if (next.players.length === 0) {
      void this.ctx.storage.deleteAll();
      this.game = createRoom(this.name);
    } else {
      void this.ctx.storage.put("game", next);
      void this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
    }
    const seated = new Set(this.game.players.map((p) => p.id));
    for (const c of this.getConnections<{ playerId: string }>()) {
      const id = c.state?.playerId;
      if (!id) continue;
      if (seated.has(id)) {
        send(c, { type: "view", view: viewFor(this.game, id) });
      } else {
        send(c, { type: "error", message: "You left the room.", fatal: "removed" });
        c.setState(null);
      }
    }
  }
}

function send(conn: Connection, msg: ServerMessage) {
  try {
    conn.send(JSON.stringify(msg));
  } catch {
    // socket already closed
  }
}

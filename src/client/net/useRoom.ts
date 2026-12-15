import { useCallback, useEffect, useRef, useState } from "react";
import PartySocket from "partysocket";
import { playerId, setPlayerId } from "../session";
import type { Action, PlayerView, ServerMessage } from "../../shared/types";

export type Fatal = Extract<ServerMessage, { type: "error" }>["fatal"];

export function useRoom(code: string, name: string, create: boolean, onFatal: (kind: Fatal, message: string) => void) {
  const [view, setView] = useState<PlayerView | null>(null);
  const [online, setOnline] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const sock = useRef<PartySocket | null>(null);
  const fatalRef = useRef(onFatal);
  fatalRef.current = onFatal;

  useEffect(() => {
    let joined = false;
    const ws = new PartySocket({ host: window.location.host, party: "room", room: code });
    sock.current = ws;
    ws.addEventListener("open", () => {
      setOnline(true);
      ws.send(JSON.stringify({ type: "join", playerId: playerId(), name, create: create && !joined }));
    });
    ws.addEventListener("close", () => setOnline(false));
    ws.addEventListener("message", (e: MessageEvent) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.type === "joined") {
        joined = true;
        setPlayerId(msg.playerId);
      } else if (msg.type === "view") {
        setView(msg.view);
      } else if (msg.type === "error") {
        if (msg.fatal) {
          ws.close();
          fatalRef.current(msg.fatal, msg.message);
        } else {
          setToast({ id: Date.now(), text: msg.message });
        }
      }
    });
    return () => {
      ws.close();
      sock.current = null;
    };
  }, [code, name, create]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const send = useCallback((action: Action) => {
    sock.current?.send(JSON.stringify(action));
  }, []);

  return { view, online, toast: toast?.text ?? null, send };
}

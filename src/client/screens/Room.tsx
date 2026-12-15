import { useCallback, useRef, useState } from "react";
import { useRoom, type Fatal } from "../net/useRoom";
import { Button, Sheet } from "../components/ui";
import RoleCard from "../components/RoleCard";
import Briefing from "../components/Briefing";
import Lobby from "./Lobby";
import Reveal from "./Reveal";
import Game from "./Game";
import GameOver from "./GameOver";
import { GAME_NAME } from "../../shared/theme";
import type { Action, PlayerView } from "../../shared/types";

export interface ScreenProps {
  view: PlayerView;
  send: (a: Action) => void;
  nameOf: (id: string | null | undefined) => string;
}

interface Props {
  code: string;
  name: string;
  create: boolean;
  onFatal: (kind: Fatal, message: string) => void;
  onLeave: () => void;
}

export default function RoomScreen({ code, name, create, onFatal, onLeave }: Props) {
  const leaving = useRef(false);
  const handleFatal = useCallback(
    (kind: Fatal, message: string) => (kind === "removed" && leaving.current ? onLeave() : onFatal(kind, message)),
    [onFatal, onLeave],
  );
  const { view, online, toast, send } = useRoom(code, name, create, handleFatal);
  const [roleOpen, setRoleOpen] = useState(false);

  if (!view) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-[15px] text-muted">
        Connecting to room {code}…
      </main>
    );
  }

  const nameOf = (id: string | null | undefined) => view.players.find((p) => p.id === id)?.name ?? "Someone";
  const props: ScreenProps = { view, send, nameOf };
  const inGame = view.phase !== "lobby" && view.phase !== "over" && view.phase !== "reveal";
  const leave = () => {
    leaving.current = true;
    send({ type: "leave" });
    setTimeout(onLeave, 500);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-bg/90 px-4 backdrop-blur-md">
        <span className="font-display text-[22px] leading-none">{GAME_NAME}</span>
        <div className="flex items-center gap-2">
          {inGame && (
            <button
              onClick={() => setRoleOpen(true)}
              className="h-8 rounded-full border border-line bg-surface px-3 text-[13px] font-semibold"
            >
              My character
            </button>
          )}
          <span className="h-8 rounded-full bg-fill px-3 text-[13px] leading-8 font-semibold tracking-[0.15em]">
            {view.code}
          </span>
        </div>
      </header>

      {!online && (
        <div className="mx-4 mb-2 animate-fade rounded-xl bg-fill px-4 py-2 text-center text-[13px] text-muted">
          Reconnecting…
        </div>
      )}

      <div key={view.phase === "lobby" ? "lobby" : view.phase === "over" ? "over" : "game"} className="flex flex-1 animate-fade flex-col">
        {view.phase === "lobby" && <Lobby {...props} onLeave={leave} />}
        {view.phase === "reveal" && <Reveal {...props} />}
        {inGame && <Game {...props} />}
        {view.phase === "over" && <GameOver {...props} onLeave={leave} />}
      </div>

      <Sheet open={roleOpen} onClose={() => setRoleOpen(false)}>
        <RoleCard {...props}>
          <Briefing view={view} />
        </RoleCard>
        <Button variant="secondary" className="mt-4 w-full" onClick={() => setRoleOpen(false)}>
          Close
        </Button>
      </Sheet>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4">
          <div className="animate-rise rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-white shadow-lg">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

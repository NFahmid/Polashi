import { Button } from "../components/ui";
import RoleCard from "../components/RoleCard";
import Briefing from "../components/Briefing";
import type { ScreenProps } from "./Room";

export default function Reveal(props: ScreenProps) {
  const { view, send } = props;
  const ready = view.ready.includes(view.me);
  const waiting = view.players.filter((p) => !view.ready.includes(p.id));

  return (
    <div className="flex flex-1 flex-col px-4 pt-4 pb-36">
      <h1 className="font-display mb-1 px-1 text-[32px] leading-tight">Your character</h1>
      <p className="mb-5 px-1 text-[15px] text-muted">Read it, remember it, then tap ready.</p>
      <RoleCard {...props}>
        <Briefing view={view} />
      </RoleCard>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <Button className="w-full" disabled={ready} onClick={() => send({ type: "ready" })}>
            {ready ? "Ready" : "I'm ready"}
          </Button>
          <p className="mt-2 h-4 truncate text-center text-[13px] text-muted">
            {view.ready.length} of {view.players.length} ready
            {ready && waiting.length > 0 && ` · waiting for ${waiting.map((p) => p.name).join(", ")}`}
          </p>
        </div>
      </footer>
    </div>
  );
}

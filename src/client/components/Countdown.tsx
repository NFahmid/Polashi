import { useEffect, useState } from "react";
import { play } from "../media/sfx";

/** Discussion timer. Purely visual: it ticks in the last ten seconds and never acts for anyone. */
export default function Countdown({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);

  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (left > 0 && left <= 10) play("tick");
  }, [left]);

  const urgent = left <= 10;
  return (
    <div
      className={`flex items-center justify-between rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors ${
        left === 0 ? "bg-mutiny-soft text-mutiny" : urgent ? "bg-gold-soft text-gold" : "bg-fill text-muted"
      }`}
      role="timer"
      aria-live={urgent ? "assertive" : "off"}
    >
      <span>{left === 0 ? "Time's up. Propose a team." : "Discussion"}</span>
      <span className="font-display text-[20px] tabular-nums">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </span>
    </div>
  );
}

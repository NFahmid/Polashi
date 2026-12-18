import { useState } from "react";
import { Button, Card, Pill, SectionLabel, Toggle } from "../components/ui";
import type { ScreenProps } from "./Room";
import { BASE_FLEET, BASE_MUTINY, EXTRA_FLEET, EXTRA_MUTINY, FACTION_SPLIT, MAX_PLAYERS, MIN_PLAYERS, TIMER_CHOICES } from "../../shared/rules";
import { FACTION_SHORT, OPTION_INFO, ROLE_NAME } from "../../shared/theme";
import type { Faction, Role, Settings } from "../../shared/types";

const RULE_KEYS = ["doubleScuttle", "spyglass"] as const;
const SHOW_KEYS = ["narration", "tableScreen"] as const;

export default function Lobby({ view, send, nameOf, onLeave }: ScreenProps & { onLeave: () => void }) {
  const [copied, setCopied] = useState(false);
  const isHost = view.me === view.hostId;
  const n = view.players.length;
  const host = view.players.find((p) => p.id === view.hostId);
  const split = FACTION_SPLIT[n];
  const offline = view.players.filter((p) => !p.connected);

  let blocker: string | null = null;
  if (n < MIN_PLAYERS) blocker = `Waiting for ${MIN_PLAYERS - n} more player${MIN_PLAYERS - n === 1 ? "" : "s"}`;
  else if (offline.length) blocker = `${offline.map((p) => p.name).join(", ")} ${offline.length === 1 ? "is" : "are"} offline`;

  const share = async () => {
    const url = `${window.location.origin}/r/${view.code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Join my game", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // user dismissed the share sheet
    }
  };

  const set = (k: keyof Settings, v: boolean) => send({ type: "settings", settings: { [k]: v } });

  return (
    <div className="flex flex-1 flex-col px-4 pb-36">
      <section className="py-8 text-center">
        <p className="text-[13px] font-medium text-muted">Room code</p>
        <p className="mt-1 text-[56px] leading-none font-bold tracking-[0.2em] pl-[0.2em]">{view.code}</p>
        <Button variant="secondary" className="mt-5 h-10! text-[14px]" onClick={share}>
          {copied ? "Link copied" : "Share invite link"}
        </Button>
      </section>

      <SectionLabel>
        Players · {n} of {MAX_PLAYERS}
      </SectionLabel>
      <Card className="mb-6">
        <ul className="divide-y divide-line">
          {view.players.map((p) => (
            <li key={p.id} className="flex h-12 items-center gap-2 px-4">
              <span className={`h-2 w-2 rounded-full ${p.connected ? "bg-fleet" : "bg-faint"}`} />
              <span className={`text-[15px] font-medium ${p.connected ? "" : "text-faint"}`}>{p.name}</span>
              {p.id === view.me && <span className="text-[13px] text-faint">You</span>}
              <span className="flex-1" />
              {p.id === view.hostId && <Pill>Host</Pill>}
              {isHost && p.id !== view.me && (
                <button
                  className="text-[13px] font-medium text-muted hover:text-mutiny"
                  onClick={() => send({ type: "kick", target: p.id })}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {!isHost && host && !host.connected && (
        <Card className="mb-6 flex items-center justify-between gap-3 p-4">
          <span className="text-[14px] text-muted">{host.name} (host) is offline.</span>
          <Button variant="secondary" className="h-9! text-[13px]" onClick={() => send({ type: "claimHost" })}>
            Become host
          </Button>
        </Card>
      )}

      <SectionLabel>Characters</SectionLabel>
      <Card className="mb-2">
        <ul className="divide-y divide-line">
          <RosterRow faction="fleet" label="Always" roles={BASE_FLEET} />
          <RosterRow faction="mutiny" label="Always" roles={BASE_MUTINY} />
          {split && split.fleet > BASE_FLEET.length && (
            <RosterRow faction="fleet" label={`${split.fleet - BASE_FLEET.length} at random from`} roles={EXTRA_FLEET} />
          )}
          {split && split.mutiny > BASE_MUTINY.length && (
            <RosterRow faction="mutiny" label={`${split.mutiny - BASE_MUTINY.length} at random from`} roles={EXTRA_MUTINY} />
          )}
        </ul>
      </Card>
      <p className="mb-2 px-1 text-[13px] text-muted">
        {split
          ? `With ${n} players: ${split.fleet} ${FACTION_SHORT.fleet}, ${split.mutiny} ${FACTION_SHORT.mutiny}.`
          : `More characters join at random as players are added, up to ${MAX_PLAYERS}.`}
      </p>

      <div className="mt-4" />
      <SectionLabel>Rules</SectionLabel>
      <Card>
        <ul className="divide-y divide-line">
          {RULE_KEYS.map((k) => (
            <SettingRow key={k} k={k} value={view.settings[k]} disabled={!isHost} onChange={set} />
          ))}
          <li className="px-4 py-3">
            <p className="text-[15px] font-medium">Discussion timer</p>
            <p className="text-[13px] text-muted">Before each team is proposed. Nothing happens when it ends.</p>
            <div role="radiogroup" aria-label="Discussion timer" className="mt-2.5 grid grid-cols-4 gap-1 rounded-full bg-fill p-1">
              {TIMER_CHOICES.map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={view.settings.timer === t}
                  disabled={!isHost}
                  onClick={() => send({ type: "settings", settings: { timer: t } })}
                  className={`h-8 rounded-full text-[13px] font-semibold transition-colors ${
                    view.settings.timer === t ? "bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-muted"
                  }`}
                >
                  {t ? `${t}s` : "Off"}
                </button>
              ))}
            </div>
          </li>
        </ul>
      </Card>

      <div className="mt-6" />
      <SectionLabel>Show</SectionLabel>
      <Card>
        <ul className="divide-y divide-line">
          {SHOW_KEYS.map((k) => (
            <SettingRow key={k} k={k} value={view.settings[k]} disabled={!isHost} onChange={set} />
          ))}
          {view.settings.tableScreen && (
            <li className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0 text-[13px] text-muted">
                Open <span className="font-semibold text-ink">{window.location.host}/r/{view.code}/table</span> on the shared screen.
              </span>
              <a
                href={`/r/${view.code}/table`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold"
              >
                Open
              </a>
            </li>
          )}
        </ul>
      </Card>

      <Button variant="plain" className="mx-auto mt-8 text-[14px]" onClick={onLeave}>
        Leave room
      </Button>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {isHost ? (
            <>
              <Button className="w-full" disabled={!!blocker} onClick={() => send({ type: "start" })}>
                Start game
              </Button>
              <p className="mt-2 h-4 text-center text-[13px] text-muted">{blocker ?? "Everyone's here?"}</p>
            </>
          ) : (
            <p className="py-3 text-center text-[15px] text-muted">
              Waiting for {nameOf(view.hostId)} to start{blocker ? ` · ${blocker}` : ""}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}

function SettingRow({
  k,
  value,
  disabled,
  onChange,
}: {
  k: keyof typeof OPTION_INFO;
  value: boolean;
  disabled: boolean;
  onChange: (k: keyof Settings, v: boolean) => void;
}) {
  const info = OPTION_INFO[k];
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="flex-1">
        <p className="text-[15px] font-medium">{info.label}</p>
        <p className="text-[13px] text-muted">{info.note}</p>
      </div>
      <Toggle label={info.label} checked={value} disabled={disabled} onChange={(v) => onChange(k, v)} />
    </li>
  );
}

function RosterRow({ faction, label, roles }: { faction: Faction; label: string; roles: Role[] }) {
  return (
    <li className="px-4 py-3">
      <p className="text-[13px] text-muted">
        <span className={`font-semibold ${faction === "fleet" ? "text-fleet" : "text-mutiny"}`}>{FACTION_SHORT[faction]}</span>
        {" · "}
        {label}
      </p>
      <p className="mt-0.5 text-[15px] font-medium">{roles.map((r) => ROLE_NAME[r]).join(", ")}</p>
    </li>
  );
}

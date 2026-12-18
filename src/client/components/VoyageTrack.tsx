import type { PlayerView } from "../../shared/types";
import { FACTION_SHORT, PLACES, TERMS } from "../../shared/theme";

/** Stops along the river, left (Kolkata, downstream) to right (Murshidabad). */
const STOPS: [number, number][] = [
  [38, 92],
  [104, 70],
  [170, 86],
  [236, 58],
  [302, 74],
];

/** Smooth curve through points (Catmull-Rom as cubic Béziers). */
function curve(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const RIVER = curve([[-10, 104], ...STOPS, [350, 60]]);

/** The five chapters as a campaign map, plus the score. */
export default function VoyageTrack({ view }: { view: PlayerView }) {
  const fleet = view.voyages.filter((v) => v.winner === "fleet").length;
  const mutiny = view.voyages.filter((v) => v.winner === "mutiny").length;
  const current = view.voyages[view.voyage];
  const rejected = current ? current.proposals.filter((p) => !p.approved).length : 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <svg viewBox="0 0 340 128" className="block w-full" role="list" aria-label="Campaign map">
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path d="M0 0 V6" stroke="var(--color-gold)" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="340" height="128" fill="url(#hatch)" />
        <text x="12" y="20" className="font-display" fontSize="13" fill="var(--color-muted)">
          Bengal, 1757
        </text>
        {/* compass */}
        <g transform="translate(318 22)" stroke="var(--color-gold)" fill="none" strokeWidth="1.2">
          <circle r="9" strokeOpacity="0.6" />
          <path d="M0 -13 L3 0 L0 13 L-3 0 Z" fill="var(--color-gold)" fillOpacity="0.5" />
          <text y="-15" textAnchor="middle" fontSize="7" fill="var(--color-gold)" stroke="none">N</text>
        </g>
        <path d={RIVER} fill="none" stroke="var(--color-river)" strokeOpacity="0.45" strokeWidth="14" strokeLinecap="round" />
        <path d={RIVER} fill="none" stroke="var(--color-river)" strokeWidth="2" strokeLinecap="round" />
        <path d={curve(STOPS)} fill="none" stroke="var(--color-gold)" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" />

        {view.phase !== "over" && view.voyage === 3 && (
          <g aria-hidden>
            {Array.from({ length: 34 }, (_, i) => (
              <line
                key={i}
                x1={(i * 53) % 340}
                y1={-10}
                x2={(i * 53) % 340 - 4}
                y2={4}
                stroke="var(--color-river)"
                strokeWidth="1.2"
                strokeLinecap="round"
                className="animate-[rain-map_1100ms_linear_infinite]"
                style={{ animationDelay: `${(i * 97) % 1100}ms` }}
              />
            ))}
          </g>
        )}

        {view.voyages.map((v, i) =>
          v.winner === "mutiny" ? (
            <g key={`smoke-${i}`} aria-hidden>
              {[0, 1, 2].map((k) => (
                <circle
                  key={k}
                  cx={STOPS[i][0] + (k - 1) * 6}
                  cy={STOPS[i][1] - 20}
                  r={4 + k}
                  fill="var(--color-faint)"
                  opacity="0.35"
                  className="animate-[smoke_2.6s_ease-out_infinite]"
                  style={{ animationDelay: `${k * 700}ms`, transformBox: "fill-box", transformOrigin: "center" }}
                />
              ))}
            </g>
          ) : null,
        )}

        {view.voyages.map((v, i) => {
          const [x, y] = STOPS[i];
          const active = i === view.voyage && !v.winner && view.phase !== "over";
          const fill = v.winner === "fleet" ? "var(--color-fleet)" : v.winner === "mutiny" ? "var(--color-mutiny)" : "var(--color-surface)";
          const ink = v.winner ? "#fffaf0" : active ? "var(--color-ink)" : "var(--color-faint)";
          return (
            <g
              key={i}
              role="listitem"
              aria-label={`${TERMS.round} ${i + 1}, ${PLACES[i]}, team of ${v.crewSize}${v.winner ? `, ${FACTION_SHORT[v.winner]} won` : ""}`}
            >
              {active && (
                <circle
                  cx={x}
                  cy={y}
                  r="16"
                  fill="none"
                  stroke="var(--color-ink)"
                  strokeWidth="2"
                  className="animate-pulse-ring"
                  style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
                />
              )}
              <circle cx={x} cy={y} r="17" fill="var(--color-gold)" opacity={v.winner || active ? 1 : 0.45} />
              <circle
                cx={x}
                cy={y}
                r="15"
                fill={fill}
                stroke={active ? "var(--color-ink)" : "none"}
                strokeWidth="2"
                className={v.winner ? "animate-pop" : undefined}
                style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
              />
              <text x={x} y={y + 5.5} textAnchor="middle" fontSize="16" fontWeight="700" fill={ink}>
                {v.crewSize}
              </text>
              <text
                x={x}
                y={y + 31}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={active ? 700 : 500}
                fill={active ? "var(--color-ink)" : "var(--color-muted)"}
              >
                {PLACES[i]}
              </text>
              {v.scuttlesToFail > 1 && (
                <text x={x} y={y - 22} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--color-mutiny)">
                  2 to fail
                </text>
              )}
            </g>
          );
        })}
        {view.phase !== "over" && (
          <g
            aria-hidden
            style={{
              transform: `translate(${STOPS[Math.min(view.voyage, 4)][0] - 34}px, ${STOPS[Math.min(view.voyage, 4)][1] - 34}px)`,
              transition: "transform 1.4s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          >
            <g className="animate-[march_1.2s_ease-in-out_infinite]">
              <path d="M6 2 V22" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M6.8 2.5 H18 L15 6.5 L18 10.5 H6.8 Z" fill="var(--color-gold)" />
            </g>
          </g>
        )}
      </svg>
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[13px]">
        <span className="font-semibold">
          <span className="text-fleet">{FACTION_SHORT.fleet} {fleet}</span>
          <span className="mx-2 text-faint">·</span>
          <span className="text-mutiny">{FACTION_SHORT.mutiny} {mutiny}</span>
        </span>
        <span className="text-muted">
          {view.phase === "over" ? "Final" : `${TERMS.round} ${Math.min(view.voyage + 1, 5)}`}
          {current && view.phase !== "over" && ` · ${PLACES[view.voyage]}`}
          {rejected > 0 && ` · ${rejected} rejected`}
        </span>
      </div>
    </div>
  );
}

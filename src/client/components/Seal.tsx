import type { ReactNode } from "react";
import type { Role } from "../../shared/types";
import { ROLE_FACTION } from "../../shared/rules";
import { ROLE_NAME } from "../../shared/theme";

/**
 * Original emblem for each character, drawn on a 100×100 grid in white strokes.
 * Each seal is a ring in the faction's colour with a gold rim.
 */
const GLYPH: Record<Role, ReactNode> = {
  // Nawab: a crown
  siraj: (
    <>
      <path d="M28 64 L25 38 L39 50 L50 30 L61 50 L75 38 L72 64 Z" />
      <path d="M28 71 H72" />
      <circle cx="50" cy="26" r="3" fill="currentColor" />
    </>
  ),
  // Commander: crossed swords
  navigator: (
    <>
      <path d="M30 72 L70 30 M66 26 L74 34" />
      <path d="M70 72 L30 30 M26 34 L34 26" />
      <path d="M27 68 L33 74 M73 68 L67 74" />
    </>
  ),
  // Mohan Lal: a shield
  firstMate: (
    <>
      <path d="M50 26 L72 34 V50 C72 63 62 71 50 76 C38 71 28 63 28 50 V34 Z" />
      <path d="M50 38 V64 M40 50 H60" />
    </>
  ),
  // Lutfunnisa Begum: a five-petal flower
  lutfunnisa: (
    <>
      <circle cx="50" cy="36" r="9" />
      <circle cx="63" cy="46" r="9" />
      <circle cx="58" cy="61" r="9" />
      <circle cx="42" cy="61" r="9" />
      <circle cx="37" cy="46" r="9" />
      <circle cx="50" cy="50" r="3.5" fill="currentColor" />
    </>
  ),
  // Sinfray: a field gun
  sinfray: (
    <>
      <path d="M26 54 L68 38 L71 46 L30 62 Z" />
      <circle cx="42" cy="64" r="9" />
      <path d="M42 64 L42 64.1" />
      <path d="M71 42 L77 40" />
    </>
  ),
  // Debshi: a spear
  debshi: (
    <>
      <path d="M50 78 V40" />
      <path d="M50 22 L58 40 H42 Z" />
      <path d="M43 46 H57" />
    </>
  ),
  // Mir Jafor: a hidden dagger
  ringleader: (
    <>
      <path d="M50 22 L56 34 V60 H44 V34 Z" />
      <path d="M36 60 H64" />
      <path d="M50 60 V74" />
      <circle cx="50" cy="78" r="3" fill="currentColor" />
    </>
  ),
  // Ghoseti Begum: a crescent and star
  siren: (
    <>
      <path d="M58 26 A25 25 0 1 0 58 74 A20 20 0 1 1 58 26 Z" />
      <path d="M66 44 L68 50 L74 50 L69 54 L71 60 L66 56 L61 60 L63 54 L58 50 L64 50 Z" />
    </>
  ),
  // Rai Durlabh: a veiled eye
  ghost: (
    <>
      <path d="M24 50 C34 36 66 36 76 50 C66 64 34 64 24 50 Z" />
      <circle cx="50" cy="50" r="6" />
      <path d="M28 70 L72 30" />
    </>
  ),
  // Omichand: merchant's scales
  castaway: (
    <>
      <path d="M50 26 V72 M38 72 H62" />
      <path d="M30 36 H70" />
      <path d="M30 36 L22 54 H38 Z M70 36 L62 54 H78 Z" />
    </>
  ),
};

export default function Seal({
  role,
  size = 56,
  className = "",
  title = true,
}: {
  role: Role;
  size?: number;
  className?: string;
  title?: boolean;
}) {
  const fleet = ROLE_FACTION[role] === "fleet";
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-label={title ? ROLE_NAME[role] : undefined}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="50" cy="50" r="48" fill="var(--color-gold)" />
      <circle cx="50" cy="50" r="44.5" fill={fleet ? "var(--color-fleet)" : "var(--color-mutiny)"} />
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="var(--color-gold-soft)"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeDasharray="2 3"
      />
      <g
        fill="none"
        stroke="#fffaf0"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "#fffaf0" }}
      >
        {GLYPH[role]}
      </g>
    </svg>
  );
}

/** The back of a character card: a gold rosette, used before reveal and as decoration. */
export function Rosette({ size = 96, className = "" }: { size?: number; className?: string }) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="50" cy="50" r="46" />
        <circle cx="50" cy="50" r="40" strokeDasharray="2 3" />
        {petals.map((a) => (
          <ellipse key={a} cx="50" cy="31" rx="7" ry="15" transform={`rotate(${a} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="9" />
      </g>
    </svg>
  );
}

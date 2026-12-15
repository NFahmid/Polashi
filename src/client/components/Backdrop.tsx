import Seal from "./Seal";
import type { Role } from "../../shared/types";

/** Faint seals of the main characters around the page edges. Purely decorative. */
const PLACED: { role: Role; className: string }[] = [
  { role: "siraj", className: "-top-10 -left-12 rotate-[-12deg]" },
  { role: "ringleader", className: "-top-6 -right-14 rotate-[10deg]" },
  { role: "navigator", className: "top-[38%] -left-16 rotate-[8deg]" },
  { role: "siren", className: "top-[46%] -right-16 rotate-[-8deg]" },
  { role: "firstMate", className: "-bottom-10 -left-8 rotate-[14deg]" },
  { role: "ghost", className: "-bottom-12 -right-10 rotate-[-16deg]" },
];

export default function Backdrop({ strong = false }: { strong?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="relative mx-auto h-full max-w-2xl">
        {PLACED.map(({ role, className }) => (
          <div key={role} className={`absolute ${className}`} style={{ opacity: strong ? 0.16 : 0.07 }}>
            <Seal role={role} size={strong ? 150 : 130} title={false} />
          </div>
        ))}
      </div>
    </div>
  );
}

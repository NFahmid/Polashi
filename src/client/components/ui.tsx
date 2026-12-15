import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Faction } from "../../shared/types";

type Variant = "primary" | "secondary" | "plain" | "fleet" | "mutiny";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-white disabled:bg-fill disabled:text-faint",
  secondary: "bg-surface text-ink border border-line disabled:text-faint",
  plain: "text-muted hover:text-ink h-auto! px-0! disabled:text-faint",
  fleet: "bg-fleet text-white disabled:bg-fill disabled:text-faint",
  mutiny: "bg-mutiny text-white disabled:bg-fill disabled:text-faint",
};

export function Button({
  variant = "primary",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`h-12 rounded-full px-5 text-[15px] font-semibold transition-[opacity,background-color] active:opacity-70 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 px-1 text-[13px] font-medium text-muted">{children}</h2>;
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "dark" | "gold" | Faction }) {
  const tones = {
    neutral: "bg-fill text-muted",
    gold: "bg-gold-soft text-gold",
    dark: "bg-ink text-white",
    fleet: "bg-fleet-soft text-fleet",
    mutiny: "bg-mutiny-soft text-mutiny",
  };
  return (
    <span className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors ${
        checked ? "bg-ink" : "bg-fill"
      } disabled:opacity-60`}
    >
      <span
        className={`absolute top-[3px] left-[3px] h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" onClick={onClose}>
      <div className="absolute inset-0 animate-fade bg-black/25" />
      <div
        className="relative max-h-[88dvh] w-full max-w-md animate-rise overflow-y-auto overscroll-contain rounded-t-3xl bg-bg p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export const factionText = (f: Faction) => (f === "fleet" ? "text-fleet" : "text-mutiny");

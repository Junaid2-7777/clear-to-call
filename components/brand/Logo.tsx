/**
 * Clear to Call identity.
 *
 * The mark is a phone handset with a tick where the "ringing" waves usually sit: a call that has been
 * cleared. It borrows the mortgage phrase "clear to close". Black badge, white handset, burgundy tick.
 * The same geometry is used for the favicon (app/icon.svg) and the social card.
 */

import { cx } from "@/lib/cx";

// Handset outline (24-unit grid). Filled and stroked with round joins so it reads at 16px.
export const HANDSET_PATH =
  "M13.83 16.57a1 1 0 0 0 1.21-.3l.36-.47A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.47.35a1 1 0 0 0-.29 1.23 14 14 0 0 0 6.39 6.39z";
export const TICK_PATH = "M13.6 5.9l2.6 2.6L21.4 3.3";

export const BRAND = {
  night: "#000000",
  ink: "#0C0C0C",
  paper: "#FFFFFF",
  /** Burgundy: the accent on light surfaces. */
  signal: "#6D001A",
  /** Bright burgundy: the accent on black (3.6:1). */
  accent: "#C21F45",
  wash: "#FBF3F5",
};

/** The standalone mark. `badge` draws the Night rounded square behind it (app icon style). */
export function Mark({
  size = 32,
  badge = true,
  tone = "dark",
  className,
}: {
  size?: number;
  badge?: boolean;
  /** dark: paper handset (for dark surfaces or the badge). light: ink handset on light surfaces. */
  tone?: "dark" | "light";
  className?: string;
}) {
  const handset = badge || tone === "dark" ? BRAND.paper : BRAND.ink;
  const tick = badge || tone === "dark" ? BRAND.accent : BRAND.signal;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      {badge && <rect width="32" height="32" rx="8" fill={BRAND.night} />}
      <g transform={badge ? "translate(5.2 5.6) scale(0.9)" : "translate(2.6 3) scale(1.12)"}>
        <path d={HANDSET_PATH} fill={handset} stroke={handset} strokeWidth="1.1" strokeLinejoin="round" />
        <path d={TICK_PATH} fill="none" stroke={tick} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Mark + wordmark. */
export function Logo({ tone = "dark", size = 30, className }: { tone?: "dark" | "light"; size?: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <Mark size={size} badge={tone === "light"} tone={tone} />
      <span
        className={cx(
          "font-display text-[1.1rem] font-semibold leading-tight tracking-[-0.02em]",
          tone === "dark" ? "text-paper" : "text-ink",
        )}
      >
        Clear to Call
      </span>
    </span>
  );
}

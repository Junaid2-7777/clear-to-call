"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Tier } from "@/lib/types";
import { TIER_LABEL } from "@/lib/scoring";

import { cx } from "@/lib/cx";
export { cx };

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:opacity-50 disabled:cursor-not-allowed",
        size === "sm" ? "h-9 px-4 text-sm" : "h-11 px-5 text-sm",
        variant === "primary" && "bg-signal text-paper hover:bg-signal-dark",
        variant === "secondary" && "bg-white text-ink border border-rule hover:border-signal/50 hover:text-signal",
        variant === "ghost" && "text-secondary hover:bg-ink/5 hover:text-ink",
        variant === "danger" && "text-rose-700 hover:bg-rose-50",
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cx("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
      aria-hidden
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-2xl border border-rule bg-white", className)}>{children}</div>;
}

export const TIER_STYLE: Record<Tier, { chip: string; bar: string; ring: string; dot: string }> = {
  clear: { chip: "bg-mint-soft text-signal-dark", bar: "bg-signal", ring: "border-signal/25", dot: "bg-signal" },
  conditional: { chip: "bg-sky-100 text-sky-800", bar: "bg-sky-600", ring: "border-sky-200", dot: "bg-sky-500" },
  refer: { chip: "bg-amber-100 text-amber-800", bar: "bg-amber-500", ring: "border-amber-200", dot: "bg-amber-500" },
  declined: { chip: "bg-slate-200 text-secondary", bar: "bg-slate-400", ring: "border-rule", dot: "bg-slate-400" },
};

export function TierChip({ tier, className }: { tier: Tier; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", TIER_STYLE[tier].chip, className)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", TIER_STYLE[tier].dot)} />
      {TIER_LABEL[tier]}
    </span>
  );
}

export function Pill({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", className)}>
      {children}
    </span>
  );
}

export function ScoreRing({ score, tier, size = 44 }: { score: number; tier: Tier; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const color = { clear: "#10734F", conditional: "#0284c7", refer: "#d97706", declined: "#94a3b8" }[tier];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E4E7E3" strokeWidth="4" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="4"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .4s ease" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-semibold tabular-nums">{score}</span>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async (e) => {
        const btn = e.currentTarget;
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = "Copied ✓";
        setTimeout(() => (btn.textContent = old), 1200);
      }}
    >
      {label}
    </Button>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{message}</div>;
}

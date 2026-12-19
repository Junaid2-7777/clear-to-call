"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Tier } from "@/lib/types";
import { TIER_LABEL } from "@/lib/scoring";

import { cx } from "@/lib/cx";
import { Alert } from "@/components/icons";
export { cx };

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "dark";
  size?: "sm" | "md";
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        size === "sm" ? "h-9 px-4 text-sm" : "h-11 px-5 text-sm",
        variant === "primary" &&
          "btn-primary",
        variant === "secondary" && "border border-rule bg-white text-ink shadow-[0_1px_2px_rgba(12,12,12,.05)] hover:border-signal/40 hover:text-signal",
        variant === "ghost" && "text-secondary hover:bg-ink/5 hover:text-ink",
        variant === "danger" && "text-rose-700 hover:bg-rose-50",
        variant === "dark" && "bg-ink text-paper hover:bg-night",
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
  return <div className={cx("lift rounded-[20px] border border-rule/80 bg-white", className)}>{children}</div>;
}

/** Small mono section label used across the product. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cx("label text-[0.68rem] text-secondary", className)}>{children}</h3>;
}

export const TIER_STYLE: Record<Tier, { chip: string; bar: string; ring: string; dot: string; stroke: string; tint: string }> = {
  clear: {
    chip: "bg-burgundy text-white",
    bar: "bg-burgundy",
    ring: "border-burgundy/25",
    dot: "bg-burgundy",
    stroke: "#6D001A",
    tint: "from-burgundy-100/80",
  },
  conditional: {
    chip: "bg-burgundy-100 text-burgundy ring-1 ring-burgundy/10",
    bar: "bg-[#B8566E]",
    ring: "border-burgundy-200",
    dot: "bg-[#B8566E]",
    stroke: "#B8566E",
    tint: "from-burgundy-50",
  },
  refer: {
    chip: "bg-black/[0.07] text-ink ring-1 ring-black/[0.06]",
    bar: "bg-[#8F8A86]",
    ring: "border-black/10",
    dot: "bg-[#6E6A67]",
    stroke: "#8F8A86",
    tint: "from-black/[0.05]",
  },
  declined: {
    chip: "bg-black/[0.03] text-secondary ring-1 ring-black/[0.06]",
    bar: "bg-[#CFCAC6]",
    ring: "border-rule",
    dot: "bg-[#B5B0AC]",
    stroke: "#CFCAC6",
    tint: "from-black/[0.025]",
  },
};

export function TierChip({ tier, className }: { tier: Tier; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TIER_STYLE[tier].chip, className)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", tier === "clear" ? "bg-white" : TIER_STYLE[tier].dot)} />
      {TIER_LABEL[tier]}
    </span>
  );
}

export function Pill({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium leading-tight", className)}>
      {children}
    </span>
  );
}

export function ScoreRing({ score, tier, size = 44 }: { score: number; tier: Tier; size?: number }) {
  const stroke = size >= 56 ? 5 : 4;
  const r = (size - stroke - 2) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ECE9E6" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={TIER_STYLE[tier].stroke}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .6s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <span
        className={cx("absolute inset-0 grid place-items-center font-semibold tabular-nums", size >= 56 ? "text-lg" : "text-sm")}
        aria-label={`Score ${score} of 100`}
      >
        {score}
      </span>
    </div>
  );
}

/** Copies text and shows "Copied ✓" for a moment. State-driven, so React keeps owning the DOM. */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch {
          setState("failed");
        }
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), 1400);
      }}
    >
      <span aria-live="polite">{state === "copied" ? "Copied ✓" : state === "failed" ? "Copy blocked" : label}</span>
    </Button>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
      <Alert size={15} className="mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

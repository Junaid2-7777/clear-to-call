"use client";

import { useEffect, useState } from "react";
import { cx } from "@/lib/cx";

/**
 * The hero "film": a resume is read, three phrases light up as proof, each one ticks a line on the
 * scorecard, and the candidate lands in Clear to Call. Real output from the demo (fictional resume).
 * Loops; with reduced motion it shows the finished state.
 */

const LINES: { text: string; mark?: number }[] = [
  { text: "Senior Mortgage Loan Officer | " },
  { text: "NMLS #1482905", mark: 0 },
  { text: "Purchase-focused senior loan officer with nearly 10 years originating residential mortgages." },
  { text: "Closed 170 loans and $60M in 2025", mark: 1 },
  { text: "Cultivated a network of 45 active DFW realtors and 6 builder sales teams;" },
  { text: "72% of production is referral-based.", mark: 2 },
];

const ROWS = [
  { label: "Active NMLS license", result: "Met" },
  { label: "Production track record", result: "5 / 5" },
  { label: "Referral relationships", result: "5 / 5" },
];

const STEPS = 9; // 0 idle · 1-6 marks and rows · 7 score · 8 tier
const TICK_MS = 900;

export default function HeroVisual() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => setStep(STEPS - 1), 0);
      return () => window.clearTimeout(t);
    }
    let s = 0;
    const id = window.setInterval(() => {
      s = (s + 1) % (STEPS + 3); // hold the finished state for a few ticks
      setStep(Math.min(s, STEPS - 1));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  const marked = (i: number) => step >= 1 + i * 2;
  const rowOn = (i: number) => step >= 2 + i * 2;
  const scored = step >= 7;
  const tiered = step >= 8;
  const r = 26;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative mx-auto aspect-[1/1.5] w-full max-w-[560px] select-none sm:aspect-[1/1.02]" aria-hidden="true">
      {/* glow */}
      <div className="absolute left-[12%] top-[8%] h-[60%] w-[60%] rounded-full bg-signal/25 blur-[90px]" />

      {/* resume */}
      <div className="absolute left-0 top-[2%] w-[94%] -rotate-[3deg] sm:w-[86%] rounded-2xl bg-paper p-6 text-ink shadow-[0_40px_80px_-20px_rgba(0,0,0,.6)] sm:p-7">
        <div className="flex items-center justify-between">
          <span className="label text-secondary">Resume · name hidden</span>
          <span className="h-2 w-10 rounded-full bg-rule" />
        </div>
        <div className="mt-4 h-3 w-1/2 rounded bg-ink/80" />
        <p className="mt-3 text-[13px] leading-relaxed text-ink/80 sm:text-sm">
          {LINES.map((l, i) =>
            l.mark === undefined ? (
              <span key={i}>{l.text} </span>
            ) : (
              <span key={i}>
                <mark
                  className={cx(
                    "rounded px-0.5 text-ink transition-colors duration-500",
                    marked(l.mark) ? "bg-mint" : "bg-transparent",
                  )}
                >
                  {l.text}
                </mark>{" "}
              </span>
            ),
          )}
        </p>
        <div className="mt-4 space-y-2">
          <div className="h-2 w-[92%] rounded bg-rule" />
          <div className="h-2 w-[80%] rounded bg-rule" />
          <div className="h-2 w-[86%] rounded bg-rule" />
        </div>
      </div>

      {/* scorecard panel */}
      <div className="absolute bottom-0 right-0 w-[88%] rounded-2xl sm:w-[68%] border border-white/10 bg-night-2/95 p-5 text-paper shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
              <circle cx="32" cy="32" r={r} stroke="rgba(255,255,255,.12)" strokeWidth="5" fill="none" />
              <circle
                cx="32"
                cy="32"
                r={r}
                stroke="var(--color-mint)"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={scored ? 0 : c}
                style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.7,.2,1)" }}
              />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-lg font-semibold tabular-nums">
              {scored ? 100 : "–"}
            </span>
          </div>
          <div className="min-w-0">
            <span className="label block text-fog">Candidate 01</span>
            <div
              className={cx(
                "mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold transition-all duration-500",
                tiered ? "bg-mint text-ink" : "bg-white/5 text-fog",
              )}
            >
              {tiered ? "✓ Clear to Call" : "Screening…"}
            </div>
          </div>
        </div>
        <ul className="mt-5 space-y-2.5">
          {ROWS.map((row, i) => (
            <li
              key={row.label}
              className={cx(
                "flex items-center justify-between gap-3 border-t border-white/10 pt-2.5 text-sm transition-all duration-500",
                rowOn(i) ? "opacity-100" : "translate-y-1 opacity-25",
              )}
            >
              <span className="min-w-0">
                <span className="block leading-snug">{row.label}</span>
                <span className="label block text-[0.62rem] text-fog">{rowOn(i) ? "Quote found in resume" : "Reading…"}</span>
              </span>
              <span className="label whitespace-nowrap text-sm text-mint">{rowOn(i) ? `✓ ${row.result}` : "…"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

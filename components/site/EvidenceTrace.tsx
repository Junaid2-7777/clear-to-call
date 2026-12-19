"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";

/**
 * Landing-page example, taken from the demo's real screening of a fictional resume (Dolores Washington).
 * Click or hover a scorecard line to see the exact words in the resume it was based on.
 */

type Key = "nmls" | "years" | "production" | "referrals" | "teaching" | "tools";

const ROWS: { key: Key; kind: string; label: string; result: string; tone: "ok" | "mid" | "gap"; note: string }[] = [
  { key: "nmls", kind: "Must-have", label: "Active NMLS license", result: "✓ Met", tone: "ok", note: "Licence number is on the resume." },
  { key: "years", kind: "Must-have", label: "5+ years originating loans", result: "✓ Met", tone: "ok", note: "Sep 2020 to today: just over six years." },
  { key: "production", kind: "Scored 0 to 5", label: "Production track record", result: "4 / 5", tone: "ok", note: "95 and 88 buyers in two years, $28M in 2025." },
  { key: "teaching", kind: "Scored 0 to 5", label: "Explains things to borrowers", result: "5 / 5", tone: "ok", note: "Runs a monthly class, about 40 people each time." },
  { key: "referrals", kind: "Scored 0 to 5", label: "Realtor referral network", result: "3 / 5", tone: "mid", note: "30 agents named, but no share of business given." },
  { key: "tools", kind: "Scored 0 to 5", label: "Loan software & compliance", result: "1 / 5", tone: "gap", note: "No software named. Becomes a question for the call." },
];

function M({ k, active, children }: { k: Key; active: Key | null; children: React.ReactNode }) {
  return (
    <mark
      className={cx(
        "rounded px-0.5 text-ink transition-colors duration-300",
        active === k ? "bg-mint shadow-[0_0_0_2px_var(--color-signal)]" : "bg-mint-soft/50",
      )}
    >
      {children}
    </mark>
  );
}

export default function EvidenceTrace() {
  const [active, setActive] = useState<Key | null>("production");

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
      <figure className="relative rounded-[22px] bg-paper p-6 text-ink shadow-[0_40px_100px_-30px_rgba(0,0,0,.9)] ring-1 ring-white/10 sm:p-8">
        <span aria-hidden className="absolute -top-px left-10 right-10 h-px bg-gradient-to-r from-transparent via-mint to-transparent" />
        <figcaption className="flex flex-wrap items-center justify-between gap-2">
          <span className="label text-secondary">Her resume, as written</span>
          <span className="label rounded-full bg-ink/5 px-2.5 py-1 text-secondary">Home Loan Advisor · Mesquite, TX</span>
        </figcaption>
        <div className="mt-5 space-y-3 text-[15px] leading-relaxed sm:text-base">
          <p>
            I help people get the keys to a home. For over six years I have worked with families, singles and retirees to
            find a loan that fits their life, and explained every step in plain words.
          </p>
          <p className="text-sm text-secondary">
            Home Loan Advisor, Hometown Loans of Texas · <M k="years" active={active}>Sep 2020 - Present</M>
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <M k="production" active={active}>
                Helped 95 families buy their first home last year, and 88 the year before.
              </M>
            </li>
            <li>
              <M k="production" active={active}>Closed $28 million in home loans in 2025</M> and have never missed a closing
              date.
            </li>
            <li>
              <M k="referrals" active={active}>Built friendships with 30 local real estate agents who send me buyers</M>.
            </li>
            <li>
              <M k="teaching" active={active}>Teach a free Saturday class on credit, saving for a down payment</M> and what to
              expect; <M k="teaching" active={active}>about 40 people attend each month</M>.
            </li>
          </ul>
          <p className="text-sm text-secondary">
            Licences: <M k="nmls" active={active}>NMLS ID 1617903 (Individual)</M>
          </p>
        </div>
      </figure>

      <div>
        <ol className="space-y-2" aria-label="Her scorecard">
          {ROWS.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(r.key)}
                onFocus={() => setActive(r.key)}
                onClick={() => setActive(r.key)}
                aria-pressed={active === r.key}
                className={cx(
                  "relative w-full overflow-hidden rounded-2xl border px-4 py-3 text-left transition duration-300",
                  active === r.key
                    ? "border-mint/40 bg-mint/[0.06] shadow-[0_0_30px_-10px_rgba(140,240,184,.4)]"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/20",
                )}
              >
                <span
                  aria-hidden
                  className={cx(
                    "absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-mint transition-transform duration-300",
                    active === r.key ? "scale-y-100" : "scale-y-0",
                  )}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="label text-fog">{r.kind}</span>
                  <span
                    className={cx(
                      "label whitespace-nowrap",
                      r.tone === "ok" && "text-mint",
                      r.tone === "mid" && "text-amber-300",
                      r.tone === "gap" && "text-fog",
                    )}
                  >
                    {r.result}
                  </span>
                </div>
                <div className="mt-1 font-medium">{r.label}</div>
                <div className="mt-0.5 text-sm text-fog">{r.note}</div>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 rounded-2xl border border-sky-300/20 bg-gradient-to-br from-sky-300/[0.09] to-transparent p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">Result: Conditional</span>
            <span className="label text-sky-200">Score 68 · call her, and ask</span>
          </div>
          <p className="mt-1 text-sm text-fog">
            “Which loan software have you used day to day to manage 95+ files a year?”
          </p>
        </div>
      </div>
    </div>
  );
}

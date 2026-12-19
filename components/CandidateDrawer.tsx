"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Ranked } from "@/lib/scoring";
import type { Evidence, Scorecard } from "@/lib/types";
import { Badges, displayName } from "./Shortlist";
import { Button, CopyButton, Kicker, Pill, ScoreRing, TierChip, cx } from "./ui";
import OutreachBox from "./OutreachBox";
import { Alert, Check, Cross } from "@/components/icons";

const FLAG_LABEL: Record<string, string> = {
  employment_gap: "Employment gap",
  short_tenure: "Short tenure",
  vague_claims: "Vague claims",
  inconsistency: "Inconsistency",
  missing_info: "Missing info",
  suspicious_content: "Suspicious content",
  other: "Other",
};

/** Find a quote in the resume, ignoring case and whitespace differences. Returns [start, end] in the original text. */
function locate(text: string, quote: string): [number, number] | null {
  const map: number[] = [];
  let norm = "";
  let lastSpace = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (lastSpace) continue;
      norm += " ";
      lastSpace = true;
    } else {
      norm += ch.toLowerCase();
      lastSpace = false;
    }
    map.push(i);
  }
  const q = quote.replace(/\s+/g, " ").trim().toLowerCase();
  let at = norm.indexOf(q);
  let len = q.length;
  if (at < 0) {
    // near match: try the longest prefix of words that appears
    const words = q.split(" ");
    for (let n = words.length - 1; n >= 4 && at < 0; n--) {
      const part = words.slice(0, n).join(" ");
      at = norm.indexOf(part);
      len = part.length;
    }
  }
  if (at < 0) return null;
  return [map[at], map[Math.min(at + len - 1, map.length - 1)] + 1];
}

function Highlighted({ text, quotes, active }: { text: string; quotes: string[]; active: string | null }) {
  const ranges = useMemo(() => {
    const rs = quotes
      .map((q) => {
        const r = locate(text, q);
        return r ? { start: r[0], end: r[1], q } : null;
      })
      .filter(Boolean) as { start: number; end: number; q: string }[];
    rs.sort((a, b) => a.start - b.start);
    const merged: typeof rs = [];
    for (const r of rs) if (!merged.length || r.start >= merged[merged.length - 1].end) merged.push(r);
    return merged;
  }, [text, quotes]);

  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("hl-active")?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [active]);

  const parts: React.ReactNode[] = [];
  let pos = 0;
  ranges.forEach((r, i) => {
    if (r.start > pos) parts.push(text.slice(pos, r.start));
    const isActive = active === r.q;
    parts.push(
      <mark key={i} id={isActive ? "hl-active" : undefined} className={cx("evidence", isActive && "active")}>
        {text.slice(r.start, r.end)}
      </mark>,
    );
    pos = r.end;
  });
  parts.push(text.slice(pos));
  return <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-secondary">{parts}</pre>;
}

function Quote({ e, onClick }: { e: Evidence; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "block w-full rounded-lg border-l-2 px-3 py-2 text-left text-[13px] leading-snug transition hover:translate-x-0.5",
        e.verified === "none" ? "border-amber-500 bg-amber-50/60 hover:bg-amber-50" : "border-burgundy/60 bg-burgundy-50 hover:bg-burgundy-100",
      )}
      title={e.verified === "none" ? "Not found in the resume: this quote doesn't count as evidence." : "Found in the resume."}
    >
      <span className="text-secondary">“{e.quote}”</span>{" "}
      <span className={cx("inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium", e.verified === "none" ? "text-amber-800" : "text-signal")}>
        {e.verified === "none" ? <Alert size={12} /> : <Check size={12} />}
        {e.verified === "exact" ? "verified" : e.verified === "near" ? "near match" : "not found in resume"}
      </span>
    </button>
  );
}

export default function CandidateDrawer({
  ranked,
  card,
  total,
  blind,
  onClose,
  onRemove,
}: {
  ranked: Ranked;
  card: Scorecard;
  total: number;
  blind: boolean;
  onClose: () => void;
  onRemove: () => void;
}) {
  const { candidate: c, result } = ranked;
  const s = c.screening!;
  const [active, setActive] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [mobileView, setMobileView] = useState<"score" | "resume">("score");
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Escape closes; Tab stays inside the drawer; the page behind doesn't scroll;
  // focus moves in, and back to where it was on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  const verifiedQuotes = useMemo(
    () =>
      [...s.criteria.flatMap((x) => x.evidence), ...s.knockouts.flatMap((x) => x.evidence), ...s.niceToHaves.flatMap((x) => x.evidence)]
        .filter((e) => e.verified !== "none")
        .map((e) => e.quote),
    [s],
  );

  const pick = (q: string) => {
    setActive(q);
    setMobileView("resume");
  };
  const resumeText = showOriginal && !blind ? c.text : c.redactedText;
  const questions = s.conditions.map((q, i) => `${i + 1}. ${q.question}`).join("\n");

  return (
    <div ref={dialogRef} className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div className="anim-fade absolute inset-0 bg-night/40 backdrop-blur-[3px]" onClick={onClose} />
      <div className="anim-drawer absolute right-0 top-0 flex h-full w-full max-w-6xl flex-col bg-paper shadow-[-30px_0_80px_-20px_rgba(0,0,0,.45)] sm:rounded-l-[28px] sm:overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-rule/80 bg-white px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <ScoreRing score={result.score} tier={result.tier} size={60} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="drawer-title" className="display text-2xl">
                  {displayName(c, ranked.rank, blind)}
                </h2>
                <TierChip tier={result.tier} />
                <Badges r={ranked} />
              </div>
              <p className="text-sm text-secondary mt-0.5">{s.summary}</p>
              {result.capReason && <p className="mt-0.5 flex items-start gap-1 text-xs text-amber-800"><Alert size={12} className="mt-0.5" /> {result.capReason}</p>}
              <p className="text-xs text-secondary mt-0.5">
                Rank #{ranked.rank} of {total} · keyword ATS would rank #{ranked.keywordRank}
                {!blind && ` · ${c.fileName}`}
                {!blind && c.profile?.totalYearsExperience != null && ` · ~${c.profile.totalYearsExperience} yrs experience`}
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-secondary transition hover:bg-ink/5 hover:text-ink"
            aria-label="Close (Esc)"
          >
            <Cross size={14} />
          </button>
        </div>

        {/* small screens: switch between the scorecard and the resume */}
        <div className="flex gap-1 border-b border-rule/80 bg-white px-5 py-2 lg:hidden" role="tablist" aria-label="View">
          {(["score", "resume"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={mobileView === v}
              onClick={() => setMobileView(v)}
              className={cx(
                "flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition",
                mobileView === v ? "bg-ink text-paper" : "text-secondary",
              )}
            >
              {v === "score" ? "Why this score" : "Resume"}
            </button>
          ))}
        </div>

        <div className="grid flex-1 overflow-hidden lg:grid-cols-[1.15fr_1fr]">
          <div className={cx("scrollbar-thin space-y-7 overflow-y-auto overscroll-contain p-5 sm:p-6", mobileView === "resume" && "max-lg:hidden")}>
            {/* Knockouts */}
            {card.knockouts.length > 0 && (
              <section>
                <Kicker>Must-haves</Kicker>
                <ul className="mt-3 space-y-2.5">
                  {card.knockouts.map((k) => {
                    const r = s.knockouts.find((x) => x.id === k.id);
                    const status = result.knockoutsFailed.includes(k.id) ? "not_met" : result.knockoutsUnclear.includes(k.id) ? "unclear" : "met";
                    return (
                      <li key={k.id} className="rounded-2xl border border-rule/80 bg-white p-4">
                        <div className="flex items-start gap-2.5 text-sm font-semibold">
                          <span
                            className={cx(
                              "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px]",
                              status === "met" ? "bg-burgundy text-white" : status === "not_met" ? "bg-ink text-white" : "bg-amber-100 text-amber-800",
                            )}
                          >
                            {status === "met" ? <Check size={12} /> : status === "not_met" ? <Cross size={12} /> : "?"}
                          </span>
                          {k.label}
                        </div>
                        {r?.note && <p className="mt-1.5 pl-[30px] text-sm leading-relaxed text-secondary">{r.note}</p>}
                        {r && r.evidence.length > 0 && (
                          <div className="mt-3 space-y-1.5">
                            {r.evidence.map((e, i) => (
                              <Quote key={i} e={e} onClick={() => pick(e.quote)} />
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Criteria */}
            <section>
              <Kicker>Why this score</Kicker>
              <ul className="mt-3 space-y-2.5">
                {card.criteria.map((k) => {
                  const r = s.criteria.find((x) => x.id === k.id);
                  const sc = result.criterion.find((x) => x.id === k.id)!;
                  return (
                    <li key={k.id} className="rounded-2xl border border-rule/80 bg-white p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">
                          {k.label} <span className="text-xs font-normal text-secondary">· {sc.weightPct}% weight</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span key={n} className={cx("h-2 w-4 rounded-full transition-colors", n <= sc.effective ? "bg-signal" : "bg-ink/[0.08]")} />
                          ))}
                          <span className="ml-1 text-xs tabular-nums text-secondary">{sc.effective}/5</span>
                        </span>
                      </div>
                      {sc.capped && (
                        <p className="mt-1 text-xs text-amber-800">
                          Model said {sc.raw}/5, capped at {sc.effective} because none of its quotes were found in the resume.
                        </p>
                      )}
                      {r?.rationale && <p className="mt-1.5 text-sm text-secondary">{r.rationale}</p>}
                      {r && r.evidence.length > 0 && (
                        <div className="mt-3 space-y-1.5">
                          {r.evidence.map((e, i) => (
                            <Quote key={i} e={e} onClick={() => pick(e.quote)} />
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Conditions */}
            <section>
              <div className="flex items-center justify-between">
                <Kicker>Conditions: ask on the call</Kicker>
                <CopyButton text={questions} label="Copy questions" />
              </div>
              <ol className="mt-3 space-y-2.5">
                {s.conditions.map((q, i) => (
                  <li key={i} className="rounded-2xl border border-burgundy-200 bg-burgundy-50 p-4">
                    <p className="text-sm font-medium">
                      {i + 1}. {q.question}
                    </p>
                    <p className="mt-0.5 text-xs text-secondary">{q.why}</p>
                  </li>
                ))}
              </ol>
            </section>

            <OutreachBox
              candidateId={c._id}
              suggested={result.tier === "clear" || result.tier === "conditional" ? "invite" : "decline"}
            />

            {/* Red flags + strengths */}
            <section className="grid sm:grid-cols-2 gap-4">
              <div>
                <Kicker>Strengths</Kicker>
                <ul className="mt-2 space-y-1 text-sm">
                  {s.strengths.map((x, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-signal">+</span>
                      {x}
                    </li>
                  ))}
                </ul>
                {card.niceToHaves.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {card.niceToHaves.map((n) => {
                      const met = s.niceToHaves.find((x) => x.id === n.id)?.met;
                      return (
                        <Pill key={n.id} className={met ? "bg-mint-soft text-signal" : "bg-ink/5 text-secondary"}>
                          {met ? "✓" : "–"} {n.label}
                        </Pill>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <Kicker>Red flags</Kicker>
                {s.redFlags.length === 0 ? (
                  <p className="mt-2 text-sm text-secondary">None found.</p>
                ) : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {s.redFlags.map((f, i) => (
                      <li key={i} className={cx("rounded-lg p-2", f.type === "suspicious_content" ? "bg-rose-50 text-rose-900" : "bg-amber-50 text-amber-900")}>
                        <b className="text-xs uppercase tracking-wide">{FLAG_LABEL[f.type]}</b>
                        <p>{f.detail}</p>
                        {f.quote && <p className="mt-1 text-xs italic opacity-80">“{f.quote}”</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-4 text-xs text-secondary">
              <span>
                {Math.round(result.verifiedRatio * 100)}% of {result.evidenceCount} quotes verified ·{" "}
                {c.llm?.cached ? "from cache" : `${((c.llm?.latencyMs ?? 0) / 1000).toFixed(1)}s`} · {c.llm?.models.join(", ")}
              </span>
              <Button variant="danger" size="sm" onClick={onRemove}>
                Remove candidate
              </Button>
            </section>
          </div>

          <div className={cx("flex-col overflow-hidden border-l border-rule/80 bg-white", mobileView === "resume" ? "flex" : "hidden lg:flex")}>
            <div className="flex items-center justify-between border-b border-rule/80 px-5 py-2.5">
              <span className="label text-[0.68rem] text-secondary">
                Resume {showOriginal && !blind ? "(original)" : "(as the scorer saw it)"}
              </span>
              {!blind && (
                <button type="button" onClick={() => setShowOriginal((v) => !v)} className="rounded-full bg-wash px-2.5 py-1 text-xs font-medium text-signal transition hover:bg-mint-soft">
                  {showOriginal ? "Show anonymised" : "Show original"}
                </button>
              )}
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto overscroll-contain p-5">
              <Highlighted text={resumeText} quotes={verifiedQuotes} active={active} />
            </div>
            <p className="border-t border-rule/80 px-5 py-2.5 text-[11px] text-secondary/80">
              Highlighted: verified evidence. Click a quote on the left to jump to it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { Ranked } from "@/lib/scoring";
import type { Evidence, Scorecard } from "@/lib/types";
import { Badges, displayName } from "./Shortlist";
import { Button, CopyButton, Pill, ScoreRing, TierChip, cx } from "./ui";
import OutreachBox from "./OutreachBox";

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
    if (active) document.getElementById("hl-active")?.scrollIntoView({ block: "center", behavior: "smooth" });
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
  return <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-700">{parts}</pre>;
}

function Quote({ e, onClick }: { e: Evidence; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "block w-full text-left rounded-md border-l-2 px-2.5 py-1.5 text-[13px] leading-snug transition hover:bg-slate-50",
        e.verified === "none" ? "border-orange-400 bg-orange-50/40" : "border-emerald-500 bg-emerald-50/30",
      )}
      title={e.verified === "none" ? "Not found in the resume: this quote doesn't count as evidence." : "Found in the resume."}
    >
      <span className="text-slate-700">“{e.quote}”</span>{" "}
      <span className={cx("whitespace-nowrap text-[11px] font-medium", e.verified === "none" ? "text-orange-700" : "text-emerald-700")}>
        {e.verified === "exact" ? "✓ verified" : e.verified === "near" ? "✓ near match" : "⚠ not found in resume"}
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const verifiedQuotes = useMemo(
    () =>
      [...s.criteria.flatMap((x) => x.evidence), ...s.knockouts.flatMap((x) => x.evidence), ...s.niceToHaves.flatMap((x) => x.evidence)]
        .filter((e) => e.verified !== "none")
        .map((e) => e.quote),
    [s],
  );

  const pick = (q: string) => setActive(q);
  const resumeText = showOriginal && !blind ? c.text : c.redactedText;
  const questions = s.conditions.map((q, i) => `${i + 1}. ${q.question}`).join("\n");

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-slate-900/30" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full max-w-6xl bg-paper shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-4 min-w-0">
            <ScoreRing score={result.score} tier={result.tier} size={56} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{displayName(c, ranked.rank, blind)}</h2>
                <TierChip tier={result.tier} />
                <Badges r={ranked} />
              </div>
              <p className="text-sm text-slate-600 mt-0.5">{s.summary}</p>
              {result.capReason && <p className="text-xs text-amber-700 mt-0.5">⚠ {result.capReason}</p>}
              <p className="text-xs text-slate-400 mt-0.5">
                Rank #{ranked.rank} of {total} · keyword ATS would rank #{ranked.keywordRank} · {c.fileName}
                {!blind && c.profile?.totalYearsExperience != null && ` · ~${c.profile.totalYearsExperience} yrs experience`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-hidden grid lg:grid-cols-[1.15fr_1fr]">
          <div className="overflow-y-auto scrollbar-thin p-5 space-y-6">
            {/* Knockouts */}
            {card.knockouts.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Must-haves</h3>
                <ul className="mt-2 space-y-2">
                  {card.knockouts.map((k) => {
                    const r = s.knockouts.find((x) => x.id === k.id);
                    const status = result.knockoutsFailed.includes(k.id) ? "not_met" : result.knockoutsUnclear.includes(k.id) ? "unclear" : "met";
                    return (
                      <li key={k.id} className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className={cx(status === "met" ? "text-emerald-600" : status === "not_met" ? "text-rose-600" : "text-amber-600")}>
                            {status === "met" ? "✓" : status === "not_met" ? "✗" : "?"}
                          </span>
                          {k.label}
                          <span className="text-xs font-normal text-slate-500">— {r?.note}</span>
                        </div>
                        {r && r.evidence.length > 0 && (
                          <div className="mt-2 space-y-1">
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
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why this score</h3>
              <ul className="mt-2 space-y-2">
                {card.criteria.map((k) => {
                  const r = s.criteria.find((x) => x.id === k.id);
                  const sc = result.criterion.find((x) => x.id === k.id)!;
                  return (
                    <li key={k.id} className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">
                          {k.label} <span className="text-xs font-normal text-slate-400">· {sc.weightPct}% weight</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span key={n} className={cx("h-2 w-4 rounded-sm", n <= sc.effective ? "bg-brand" : "bg-slate-200")} />
                          ))}
                          <span className="ml-1 text-xs tabular-nums text-slate-600">{sc.effective}/5</span>
                        </span>
                      </div>
                      {sc.capped && (
                        <p className="mt-1 text-xs text-orange-700">
                          Model said {sc.raw}/5, capped at {sc.effective} because none of its quotes were found in the resume.
                        </p>
                      )}
                      {r?.rationale && <p className="mt-1.5 text-sm text-slate-600">{r.rationale}</p>}
                      {r && r.evidence.length > 0 && (
                        <div className="mt-2 space-y-1">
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
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Conditions: ask on the call</h3>
                <CopyButton text={questions} label="Copy questions" />
              </div>
              <ol className="mt-2 space-y-2">
                {s.conditions.map((q, i) => (
                  <li key={i} className="rounded-lg border border-sky-200 bg-sky-50/50 p-3">
                    <p className="text-sm font-medium">
                      {i + 1}. {q.question}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{q.why}</p>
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
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Strengths</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {s.strengths.map((x, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-emerald-600">+</span>
                      {x}
                    </li>
                  ))}
                </ul>
                {card.niceToHaves.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {card.niceToHaves.map((n) => {
                      const met = s.niceToHaves.find((x) => x.id === n.id)?.met;
                      return (
                        <Pill key={n.id} className={met ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}>
                          {met ? "✓" : "–"} {n.label}
                        </Pill>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Red flags</h3>
                {s.redFlags.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">None found.</p>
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

            <section className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400">
              <span>
                {Math.round(result.verifiedRatio * 100)}% of {result.evidenceCount} quotes verified ·{" "}
                {c.llm?.cached ? "from cache" : `${((c.llm?.latencyMs ?? 0) / 1000).toFixed(1)}s`} · {c.llm?.models.join(", ")}
              </span>
              <Button variant="danger" size="sm" onClick={onRemove}>
                Remove candidate
              </Button>
            </section>
          </div>

          <div className="hidden lg:flex flex-col border-l border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Resume {showOriginal && !blind ? "(original)" : "(as the scorer saw it)"}
              </span>
              {!blind && (
                <button onClick={() => setShowOriginal((v) => !v)} className="text-xs text-brand hover:underline">
                  {showOriginal ? "Show anonymised" : "Show original"}
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin p-4">
              <Highlighted text={resumeText} quotes={verifiedQuotes} active={active} />
            </div>
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
              Highlighted: verified evidence. Click a quote on the left to jump to it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

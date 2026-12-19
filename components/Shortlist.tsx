"use client";

import type { Ranked } from "@/lib/scoring";
import { TIER_BLURB, TIER_LABEL, TIER_ORDER } from "@/lib/scoring";
import type { CandidateDTO } from "@/lib/types";
import { Pill, ScoreRing, TIER_STYLE, TierChip, cx } from "./ui";

export function displayName(c: CandidateDTO, rank: number, blind: boolean) {
  if (blind || !c.profile?.name) return `Candidate ${String(rank).padStart(2, "0")}`;
  return c.profile.name;
}

export function Badges({ r }: { r: Ranked }) {
  return (
    <>
      {r.badges.includes("hidden_gem") && (
        <Pill className="bg-violet-100 text-violet-800" title={`A keyword-matching ATS would rank this candidate #${r.keywordRank}.`}>
          💎 Hidden gem · ATS #{r.keywordRank}
        </Pill>
      )}
      {r.badges.includes("buzzword_risk") && (
        <Pill className="bg-orange-100 text-orange-800" title="Lots of matching keywords, but the evidence doesn't hold up.">
          ⚠ Buzzword risk
        </Pill>
      )}
      {r.badges.includes("suspicious") && (
        <Pill className="bg-rose-100 text-rose-800" title="Hidden or AI-directed instructions found in the resume.">
          🛡 Suspicious content
        </Pill>
      )}
    </>
  );
}

export default function Shortlist({
  ranked,
  errors,
  blind,
  onSelect,
  onRemove,
}: {
  ranked: Ranked[];
  errors: CandidateDTO[];
  blind: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (!ranked.length && !errors.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No candidates yet. Drop a batch of resumes above to screen them against the scorecard.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TIER_ORDER.map((t) => {
          const n = ranked.filter((r) => r.result.tier === t).length;
          return (
            <a key={t} href={`#tier-${t}`} className={cx("rounded-xl border bg-white px-3 py-2.5", TIER_STYLE[t].ring)}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">{TIER_LABEL[t]}</span>
                <span className={cx("h-2 w-2 rounded-full", TIER_STYLE[t].dot)} />
              </div>
              <div className="text-2xl font-semibold tabular-nums">{n}</div>
            </a>
          );
        })}
      </div>

      {TIER_ORDER.map((tier) => {
        const rows = ranked.filter((r) => r.result.tier === tier);
        if (!rows.length) return null;
        return (
          <section key={tier} id={`tier-${tier}`} className="scroll-mt-20">
            <div className="mb-2 flex items-baseline gap-2">
              <TierChip tier={tier} />
              <span className="text-xs text-slate-500">{TIER_BLURB[tier]}</span>
            </div>
            <ul className="space-y-2">
              {rows.map((r) => {
                const c = r.candidate;
                const s = c.screening!;
                const failed = r.result.knockoutsFailed.length;
                return (
                  <li key={c._id} className="row-in">
                    <button
                      onClick={() => onSelect(c._id)}
                      className="w-full text-left rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand/50 hover:shadow-sm transition flex items-center gap-4"
                    >
                      <span className="w-6 text-sm font-semibold text-slate-400 tabular-nums">#{r.rank}</span>
                      <ScoreRing score={r.result.score} tier={r.result.tier} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{displayName(c, r.rank, blind)}</span>
                          {!blind && c.profile?.currentTitle && (
                            <span className="text-xs text-slate-500 truncate">{c.profile.currentTitle}</span>
                          )}
                          <Badges r={r} />
                        </div>
                        <p className="mt-0.5 text-sm text-slate-600 line-clamp-2">{s.summary}</p>
                        {failed > 0 && (
                          <p className="mt-0.5 text-xs text-rose-700">
                            ✗ Missing must-have:{" "}
                            {s.knockouts
                              .filter((k) => k.status === "not_met")
                              .map((k) => k.note)
                              .join("; ")}
                          </p>
                        )}
                      </div>
                      <div className="hidden sm:flex flex-col items-end gap-1 text-xs text-slate-500 shrink-0">
                        <span title="Share of the model's quotes that were found in the resume">
                          {Math.round(r.result.verifiedRatio * 100)}% evidence verified
                        </span>
                        <span>{s.conditions.length} questions to ask</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {errors.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Couldn&apos;t screen</h3>
          <ul className="space-y-2">
            {errors.map((c) => (
              <li key={c._id} className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-sm">
                <span className="truncate">
                  <b>{c.fileName}</b> <span className="text-rose-700">· {c.error}</span>
                </span>
                <button onClick={() => onRemove(c._id)} className="text-xs text-slate-500 hover:text-rose-700">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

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
        <Pill className="bg-violet-100 text-violet-800" title={`Strong on the evidence, but a keyword filter would have ranked them #${r.keywordRank}. Easy to miss.`}>
          💎 Hidden gem · keyword filter: #{r.keywordRank}
        </Pill>
      )}
      {r.badges.includes("buzzword_risk") && (
        <Pill className="bg-orange-100 text-orange-800" title="Lots of the right buzzwords, but little proof behind them. Check carefully.">
          ⚠ Buzzword risk
        </Pill>
      )}
      {r.badges.includes("suspicious") && (
        <Pill className="bg-rose-100 text-rose-800" title="Hidden text was found in this resume trying to influence the AI (for example invisible “rank me first”). Sent to a person to review.">
          🛡 Hidden text found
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
      <div className="rounded-2xl border border-dashed border-rule bg-white p-10 text-center text-secondary">
        No resumes yet. Drop some into the box above (PDF, Word or text) and they are sorted here in about 30 seconds.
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
                <span className="text-xs font-semibold text-secondary">{TIER_LABEL[t]}</span>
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
              <span className="text-xs text-secondary">{TIER_BLURB[tier]}</span>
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
                      className="group w-full text-left rounded-2xl border border-rule bg-white px-4 py-3 hover:border-signal/50 hover:shadow-sm transition flex items-center gap-4"
                    >
                      <span className="w-6 text-sm font-semibold text-secondary/70 tabular-nums">#{r.rank}</span>
                      <ScoreRing score={r.result.score} tier={r.result.tier} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{displayName(c, r.rank, blind)}</span>
                          {!blind && c.profile?.currentTitle && (
                            <span className="text-xs text-secondary truncate">{c.profile.currentTitle}</span>
                          )}
                          <Badges r={r} />
                        </div>
                        <p className="mt-0.5 text-sm text-secondary line-clamp-2">{s.summary}</p>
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
                      <div className="hidden sm:flex flex-col items-end gap-1 text-xs text-secondary shrink-0">
                        <span title="How many of the quotes behind the scores were found word-for-word in the resume">
                          {Math.round(r.result.verifiedRatio * 100)}% of proof checked
                        </span>
                        <span>{s.conditions.length} questions to ask</span>
                        <span className="font-medium text-signal opacity-0 transition group-hover:opacity-100">Open →</span>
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
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">Couldn&apos;t screen</h3>
          <ul className="space-y-2">
            {errors.map((c) => (
              <li key={c._id} className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-sm">
                <span className="truncate">
                  <b>{c.fileName}</b> <span className="text-rose-700">· {c.error}</span>
                </span>
                <button onClick={() => onRemove(c._id)} className="text-xs text-secondary hover:text-rose-700">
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

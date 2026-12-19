"use client";

import type { Ranked } from "@/lib/scoring";
import { TIER_BLURB, TIER_LABEL, TIER_ORDER } from "@/lib/scoring";
import type { CandidateDTO } from "@/lib/types";
import { Pill, ScoreRing, TIER_STYLE, TierChip, cx } from "./ui";
import { Alert, ArrowRight, Cross, Gem, Shield } from "@/components/icons";

export function displayName(c: CandidateDTO, rank: number, blind: boolean) {
  if (blind || !c.profile?.name) return `Candidate ${String(rank).padStart(2, "0")}`;
  return c.profile.name;
}

export function Badges({ r }: { r: Ranked }) {
  return (
    <>
      {r.badges.includes("hidden_gem") && (
        <Pill className="bg-burgundy-100 text-burgundy ring-1 ring-burgundy/10" title={`Strong on the evidence, but a keyword filter would have ranked them #${r.keywordRank}. Easy to miss.`}>
          <Gem size={12} /> Hidden gem · keyword filter: #{r.keywordRank}
        </Pill>
      )}
      {r.badges.includes("buzzword_risk") && (
        <Pill className="bg-amber-50 text-amber-900 ring-1 ring-amber-700/15" title="Lots of the right buzzwords, but little proof behind them. Check carefully.">
          <Alert size={12} /> Buzzword risk
        </Pill>
      )}
      {r.badges.includes("suspicious") && (
        <Pill className="bg-black text-white" title="Hidden text was found in this resume trying to influence the AI (for example invisible “rank me first”). Sent to a person to review.">
          <Shield size={12} /> Hidden text found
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
      <div className="rounded-[20px] border border-dashed border-rule bg-white/60 px-6 py-14 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-wash text-xl text-signal" aria-hidden>
          ⇣
        </div>
        <p className="mt-4 font-medium">No resumes yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-secondary">
          Drop some into the box above (PDF, Word or text). Each is sorted into the list in about 30 seconds.
        </p>
      </div>
    );
  }

  const total = Math.max(1, ranked.length);

  return (
    <div className="space-y-7">
      <div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIER_ORDER.map((t) => {
            const n = ranked.filter((r) => r.result.tier === t).length;
            return (
              <a
                key={t}
                href={`#tier-${t}`}
                className={cx(
                  "group relative overflow-hidden rounded-2xl border bg-white px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-md",
                  TIER_STYLE[t].ring,
                  n === 0 && "opacity-60",
                )}
              >
                <span aria-hidden className={cx("absolute inset-x-0 top-0 h-12 bg-gradient-to-b to-transparent opacity-70", TIER_STYLE[t].tint)} />
                <span className="relative flex items-center justify-between">
                  <span className="text-xs font-semibold text-secondary">{TIER_LABEL[t]}</span>
                  <span className={cx("h-2 w-2 rounded-full", TIER_STYLE[t].dot)} />
                </span>
                <span className="relative mt-1 flex items-baseline gap-1.5">
                  <span className="display text-3xl tabular-nums">{n}</span>
                  <span className="text-xs text-secondary">{Math.round((n / total) * 100)}%</span>
                </span>
              </a>
            );
          })}
        </div>
        <div className="mt-2.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {TIER_ORDER.map((t) => {
            const n = ranked.filter((r) => r.result.tier === t).length;
            return n ? <span key={t} className={cx("h-full transition-[flex] duration-500", TIER_STYLE[t].bar)} style={{ flex: n }} /> : null;
          })}
        </div>
      </div>

      {TIER_ORDER.map((tier) => {
        const rows = ranked.filter((r) => r.result.tier === tier);
        if (!rows.length) return null;
        return (
          <section key={tier} id={`tier-${tier}`} className="scroll-mt-20" aria-label={TIER_LABEL[tier]}>
            <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 px-1">
              <TierChip tier={tier} />
              <span className="text-xs text-secondary">{TIER_BLURB[tier]}</span>
              <span className="ml-auto font-mono text-[11px] text-secondary/70">{rows.length}</span>
            </div>
            <ul className="space-y-2">
              {rows.map((r, idx) => {
                const c = r.candidate;
                const s = c.screening!;
                const failed = r.result.knockoutsFailed.length;
                return (
                  <li key={c._id} className="row-in" style={{ animationDelay: `${Math.min(idx, 8) * 30}ms` }}>
                    <button
                      type="button"
                      onClick={() => onSelect(c._id)}
                      className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[18px] border border-rule/80 bg-white px-4 py-3.5 text-left transition duration-200 hover:-translate-y-px hover:border-signal/35 hover:shadow-[0_12px_30px_-16px_rgba(14,27,22,.35)]"
                    >
                      <span aria-hidden className={cx("absolute inset-y-3 left-0 w-[3px] rounded-r-full opacity-0 transition group-hover:opacity-100", TIER_STYLE[tier].bar)} />
                      <span className="w-7 shrink-0 font-mono text-xs tabular-nums text-secondary/70">#{r.rank}</span>
                      <ScoreRing score={r.result.score} tier={r.result.tier} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-semibold">{displayName(c, r.rank, blind)}</span>
                          {!blind && c.profile?.currentTitle && (
                            <span className="text-xs text-secondary">{c.profile.currentTitle}</span>
                          )}
                          <Badges r={r} />
                        </div>
                        <p className="text-pretty mt-1 text-sm leading-snug text-secondary">{s.summary}</p>
                        {failed > 0 && (
                          <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-ink">
                            <Cross size={12} /> Missing must-have:{" "}
                            {s.knockouts
                              .filter((k) => k.status === "not_met")
                              .map((k) => k.note)
                              .join("; ")}
                          </p>
                        )}
                      </div>
                      <div className="hidden shrink-0 flex-col items-end gap-1.5 text-xs text-secondary sm:flex">
                        <span
                          className="flex items-center gap-1.5"
                          title="How many of the quotes behind the scores were found word-for-word in the resume"
                        >
                          <span className="h-1 w-12 overflow-hidden rounded-full bg-ink/[0.06]">
                            <span className="block h-full rounded-full bg-signal" style={{ width: `${Math.round(r.result.verifiedRatio * 100)}%` }} />
                          </span>
                          {Math.round(r.result.verifiedRatio * 100)}% proof checked
                        </span>
                        <span>
                          {s.conditions.length} question{s.conditions.length === 1 ? "" : "s"} to ask
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-signal opacity-0 transition group-hover:opacity-100">Open <ArrowRight size={13} /></span>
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
          <h3 className="label mb-2 px-1 text-secondary">Couldn&apos;t screen</h3>
          <ul className="space-y-2">
            {errors.map((c) => (
              <li key={c._id} className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 px-4 py-2.5 text-sm">
                <span className="min-w-0 break-words">
                  <b className="break-all">{c.fileName}</b> <span className="text-rose-700">· {c.error}</span>
                </span>
                <button type="button" onClick={() => onRemove(c._id)} className="shrink-0 text-xs text-secondary hover:text-rose-700">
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

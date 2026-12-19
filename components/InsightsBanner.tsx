"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import type {
  InsightSuggestion,
  Insights,
  RoleDTO,
  Scorecard,
} from "@/lib/types";
import { Button, cx } from "./ui";

function applySuggestion(card: Scorecard, s: InsightSuggestion): Scorecard {
  switch (s.kind) {
    case "relax_knockout":
      return {
        ...card,
        knockouts: card.knockouts.map((k) =>
          k.id === s.targetId
            ? {
                ...k,
                label: s.proposedLabel || k.label,
                description: s.proposedDescription || k.description,
              }
            : k,
        ),
      };
    case "remove_knockout":
      return {
        ...card,
        knockouts: card.knockouts.filter((k) => k.id !== s.targetId),
      };
    case "reweight": {
      const w = new Map(
        s.proposedWeights.map((x) => [x.id, Math.round(x.weight)]),
      );
      return {
        ...card,
        criteria: card.criteria.map((c) => ({
          ...c,
          weight: w.get(c.id) ?? c.weight,
        })),
      };
    }
    case "add_criterion": {
      const next =
        Math.max(
          0,
          ...card.criteria.map((c) => Number(c.id.replace(/\D/g, "")) || 0),
        ) + 1;
      return {
        ...card,
        criteria: [
          ...card.criteria,
          {
            id: `c${next}`,
            label: s.proposedLabel || "New criterion",
            description: s.proposedDescription || "",
            weight: 5,
          },
        ],
      };
    }
  }
}

/** Has this suggestion already been applied to the current scorecard? */
function isApplied(card: Scorecard, s: InsightSuggestion): boolean {
  switch (s.kind) {
    case "relax_knockout": {
      const k = card.knockouts.find((x) => x.id === s.targetId);
      return !!k && !!s.proposedLabel && k.label === s.proposedLabel;
    }
    case "remove_knockout":
      return !card.knockouts.some((k) => k.id === s.targetId);
    case "reweight":
      return s.proposedWeights.every(
        (w) =>
          card.criteria.find((c) => c.id === w.id)?.weight ===
          Math.round(w.weight),
      );
    case "add_criterion":
      return card.criteria.some((c) => c.label === s.proposedLabel);
  }
}

function describeApplied(s: InsightSuggestion) {
  switch (s.kind) {
    case "relax_knockout":
      return `Must-have is now “${s.proposedLabel}”`;
    case "remove_knockout":
      return "Must-have dropped";
    case "reweight":
      return "Criteria re-weighted";
    case "add_criterion":
      return `Added criterion “${s.proposedLabel}”`;
  }
}

function describe(card: Scorecard, s: InsightSuggestion) {
  const k = card.knockouts.find((x) => x.id === s.targetId);
  switch (s.kind) {
    case "relax_knockout":
      return `Relax must-have “${k?.label}” → “${s.proposedLabel}”`;
    case "remove_knockout":
      return `Drop must-have “${k?.label}”`;
    case "reweight":
      return (
        "Re-weight: " +
        s.proposedWeights
          .map(
            (w) =>
              `${card.criteria.find((c) => c.id === w.id)?.label ?? w.id} ${w.weight}`,
          )
          .join(", ")
      );
    case "add_criterion":
      return `Add criterion “${s.proposedLabel}”`;
  }
}

export default function InsightsBanner({
  role,
  card,
  candidateCount,
  onInsights,
  onApply,
}: {
  role: RoleDTO;
  card: Scorecard;
  candidateCount: number;
  onInsights: (i: Insights) => void;
  onApply: (next: Scorecard) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ins = role.insights;
  const stale =
    ins &&
    (ins.criteriaHash !== role.criteriaHash ||
      ins.candidateCount !== candidateCount);

  async function analyse() {
    setBusy(true);
    setError(null);
    try {
      const { insights } = await api<{ insights: Insights }>(
        `/api/roles/${role._id}/insights`,
        { method: "POST" },
      );
      onInsights(insights);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (candidateCount < 3) return null;

  if (!ins) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3">
        <span className="text-sm">
          <b>Pool insights.</b> Let the agent look across all {candidateCount}{" "}
          candidates for patterns and scorecard fixes.
        </span>
        <Button size="sm" onClick={analyse} loading={busy}>
          Analyse the pool
        </Button>
        {busy && <p className="w-full text-xs text-slate-500">Reasoning across every candidate at once. This takes a minute or two.</p>}
        {error && <p className="w-full text-xs text-rose-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
            Pool insights
          </p>
          <h3 className="font-semibold leading-snug">{ins.headline}</h3>
          <p className="mt-1 text-sm text-slate-600">{ins.summary}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={analyse} loading={busy}>
          {stale ? "Refresh (pool changed)" : "Refresh"}
        </Button>
      </div>
      {ins.gaps.length > 0 && (
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm text-slate-700">
          {ins.gaps.map((g, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-indigo-500">→</span>
              {g}
            </li>
          ))}
        </ul>
      )}
      {ins.suggestions.length > 0 && (
        <div className="mt-3 space-y-2">
          {ins.suggestions.map((s, i) => {
            const applied = isApplied(card, s);
            return (
              <div
                key={i}
                className={cx(
                  "flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2",
                  applied
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-indigo-100 bg-white",
                )}
              >
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    {applied ? describeApplied(s) : describe(card, s)}
                  </p>
                  <p className="text-xs text-slate-500">{s.rationale}</p>
                </div>
                {applied ? (
                  <span className="text-xs font-semibold text-emerald-700">
                    ✓ Applied
                  </span>
                ) : (
                  <Button
                    size="sm"
                    loading={applying === i}
                    onClick={async () => {
                      setApplying(i);
                      try {
                        await onApply(applySuggestion(card, s));
                      } catch (e) {
                        setError((e as Error).message);
                      } finally {
                        setApplying(null);
                      }
                    }}
                  >
                    Apply
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

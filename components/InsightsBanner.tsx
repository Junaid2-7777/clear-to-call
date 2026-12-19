"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import type {
  InsightSuggestion,
  Insights,
  RoleDTO,
  Scorecard,
} from "@/lib/types";
import { weightPercentages } from "@/lib/scoring";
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
      return "Priorities changed";
    case "add_criterion":
      return `Now also scoring “${s.proposedLabel}”`;
  }
}

function describe(card: Scorecard, s: InsightSuggestion) {
  const k = card.knockouts.find((x) => x.id === s.targetId);
  switch (s.kind) {
    case "relax_knockout":
      return `Loosen the must-have “${k?.label}” to “${s.proposedLabel}”`;
    case "remove_knockout":
      return `Drop the must-have “${k?.label}”`;
    case "reweight": {
      // proposedWeights are raw 0-10 slider values; show the share each would get, like the sliders do.
      const pct = weightPercentages(applySuggestion(card, s));
      return (
        "Change what matters most: " +
        s.proposedWeights
          .map((w) => `${card.criteria.find((c) => c.id === w.id)?.label ?? w.id} ${pct[w.id] ?? 0}%`)
          .join(", ")
      );
    }
    case "add_criterion":
      return `Also score “${s.proposedLabel}”`;
  }
}

/** Swap the anonymous ids the model wrote (C01…) for the names shown in the list. */
function withNames(text: string, ins: Insights, nameOf: (fileName: string) => string | undefined) {
  if (!ins.idMap) return text;
  return text.replace(/\bC\d{2,3}\b/g, (cid) => {
    const file = ins.idMap?.[cid];
    return (file && nameOf(file)) || cid;
  });
}

export default function InsightsBanner({
  role,
  card,
  candidateCount,
  nameOf,
  onInsights,
  onApply,
}: {
  role: RoleDTO;
  card: Scorecard;
  candidateCount: number;
  nameOf: (fileName: string) => string | undefined;
  onInsights: (i: Insights) => void;
  onApply: (next: Scorecard) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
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
      setOpen(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (candidateCount < 3) return null;

  if (!ins) {
    return (
      <div className="lift flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-rule/80 bg-white px-5 py-4">
        <div className="min-w-0 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-wash text-xs text-signal">✦</span>
            Second opinion on the whole pile
          </p>
          <p className="text-secondary">
            The AI looks across all {candidateCount} people at once and suggests changes to your checklist.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={analyse} loading={busy}>
          Look across everyone
        </Button>
        {busy && (
          <p className="w-full text-xs text-secondary">
            Reading every candidate side by side. This takes a minute or two; you can keep working.
          </p>
        )}
        {error && <p className="w-full text-xs text-rose-700">{error}</p>}
      </div>
    );
  }

  const name = (t: string) => withNames(t, ins, nameOf);
  const pending = ins.suggestions.filter((sg) => !isApplied(card, sg)).length;

  return (
    <div className="overflow-hidden rounded-[20px] border border-signal/20 bg-gradient-to-br from-wash via-wash/60 to-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
      >
        <div className="min-w-0">
          <p className="label flex items-center gap-2 text-signal">
            <span aria-hidden>✦</span> What the AI noticed across everyone
          </p>
          <h3 className="mt-1 font-semibold leading-snug">{name(ins.headline)}</h3>
        </div>
        <span className="mt-1 shrink-0 whitespace-nowrap rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-signal ring-1 ring-signal/15">
          {open ? "Hide ▴" : pending > 0 ? `${pending} suggestion${pending === 1 ? "" : "s"} ▾` : "Details ▾"}
        </span>
      </button>
      {open && (
        <div className="border-t border-signal/10 px-5 pb-5 pt-3">
          <p className="text-sm text-secondary">{name(ins.summary)}</p>
          {ins.gaps.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-sm">
              {ins.gaps.map((g, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-signal" aria-hidden>
                    →
                  </span>
                  {name(g)}
                </li>
              ))}
            </ul>
          )}
          {ins.suggestions.length > 0 && (
            <>
              <p className="label mt-5 text-secondary">Suggested changes · nothing changes until you click Apply</p>
              <div className="mt-2 space-y-2">
                {ins.suggestions.map((sg, i) => {
                  const applied = isApplied(card, sg);
                  return (
                    <div
                      key={i}
                      className={cx(
                        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition",
                        applied ? "border-signal/30 bg-mint-soft/40" : "border-rule bg-white",
                      )}
                    >
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium">{applied ? describeApplied(sg) : describe(card, sg)}</p>
                        <p className="mt-0.5 text-xs text-secondary">{name(sg.rationale)}</p>
                      </div>
                      {applied ? (
                        <span className="text-xs font-semibold text-signal">✓ Applied</span>
                      ) : (
                        <Button
                          size="sm"
                          loading={applying === i}
                          onClick={async () => {
                            setApplying(i);
                            try {
                              await onApply(applySuggestion(card, sg));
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
            </>
          )}
          <div className="mt-4 flex items-center gap-3">
            <Button size="sm" variant="ghost" onClick={analyse} loading={busy}>
              {stale ? "Look again (the pile changed)" : "Look again"}
            </Button>
          </div>
          {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
        </div>
      )}
    </div>
  );
}

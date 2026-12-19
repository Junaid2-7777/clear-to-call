"use client";

import { weightPercentages } from "@/lib/scoring";
import type { Scorecard } from "@/lib/types";
import { Card, Kicker, cx } from "./ui";

export default function WeightPanel({
  card,
  onChange,
  blind,
  onBlind,
}: {
  card: Scorecard;
  onChange: (next: Scorecard) => void;
  blind: boolean;
  onBlind: (b: boolean) => void;
}) {
  const pct = weightPercentages(card);
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-rule/70 bg-gradient-to-b from-wash/60 to-white px-5 pb-4 pt-5">
        <h3 className="font-semibold">What matters most</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-secondary">Drag to re-weight. The list re-sorts instantly, no AI call needed.</p>
      </div>
      <div className="space-y-4 px-5 py-5">
        {card.criteria.map((c) => (
          <label key={c.id} className="block">
            <span className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium leading-tight">{c.label}</span>
              <span className="shrink-0 rounded-md bg-ink/[0.04] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-secondary">{pct[c.id]}%</span>
            </span>
            <input
              type="range"
              aria-label={`Weight for ${c.label}`}
              min={0}
              max={10}
              step={1}
              value={c.weight}
              onChange={(e) =>
                onChange({
                  ...card,
                  criteria: card.criteria.map((x) => (x.id === c.id ? { ...x, weight: Number(e.target.value) } : x)),
                })
              }
              className="range mt-1 w-full"
              style={{ "--fill": `${c.weight * 10}%` } as React.CSSProperties}
            />
          </label>
        ))}
      </div>

      {card.knockouts.length > 0 && (
        <div className="border-t border-rule/70 px-5 py-4">
          <Kicker>Must-haves</Kicker>
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {card.knockouts.map((k) => (
              <li key={k.id} className="flex gap-2.5">
                <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-bright" />
                {k.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-rule/70 px-5 py-4 text-sm">
        <span>
          <span className="font-medium">Blind mode</span>
          <span className="block text-xs text-secondary">Hide names in the list</span>
        </span>
        <span className="relative inline-flex">
          <input type="checkbox" role="switch" checked={blind} onChange={(e) => onBlind(e.target.checked)} className="peer sr-only" />
          <span
            aria-hidden
            className={cx(
              "h-6 w-11 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-signal peer-focus-visible:ring-offset-2",
              blind ? "bg-signal" : "bg-ink/15",
            )}
          />
          <span
            aria-hidden
            className={cx(
              "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]",
              blind && "translate-x-5",
            )}
          />
        </span>
      </label>
    </Card>
  );
}

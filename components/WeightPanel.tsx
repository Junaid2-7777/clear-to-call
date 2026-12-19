"use client";

import { weightPercentages } from "@/lib/scoring";
import type { Scorecard } from "@/lib/types";
import { Card } from "./ui";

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
    <Card className="p-4">
      <h3 className="font-semibold text-sm">What matters most</h3>
      <p className="text-xs text-slate-500 mt-0.5">Drag to re-weight. The shortlist re-ranks instantly, no AI call needed.</p>
      <div className="mt-4 space-y-4">
        {card.criteria.map((c) => (
          <label key={c.id} className="block">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium leading-tight">{c.label}</span>
              <span className="text-xs tabular-nums text-slate-500 shrink-0">{pct[c.id]}%</span>
            </div>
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
              className="mt-1 w-full accent-[var(--color-brand)]"
            />
          </label>
        ))}
      </div>

      {card.knockouts.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Must-haves</h4>
          <ul className="mt-2 space-y-1 text-sm">
            {card.knockouts.map((k) => (
              <li key={k.id} className="flex gap-2">
                <span className="text-rose-600">●</span>
                {k.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <label className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
        <span>
          <span className="font-medium">Blind mode</span>
          <span className="block text-xs text-slate-500">Hide names in the list</span>
        </span>
        <input type="checkbox" checked={blind} onChange={(e) => onBlind(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand)]" />
      </label>
    </Card>
  );
}

"use client";

import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";

/**
 * A two-slider version of the app's "What matters most" panel. The 0-5 scores are the real demo scores
 * for two of the five criteria (fictional resumes); moving a slider re-ranks the list instantly, with no AI call.
 */
const PEOPLE = [
  { name: "Maria Gonzalez", prod: 5, comm: 4 },
  { name: "Rachel Thompson", prod: 5, comm: 3 },
  { name: "Dolores Washington", prod: 4, comm: 5 },
  { name: "Kevin O'Brien", prod: 4, comm: 2 },
];
const ROW = 44;

export default function MiniReRank() {
  const [wp, setWp] = useState(8);
  const [wc, setWc] = useState(3);

  const ranked = useMemo(() => {
    const total = Math.max(1, wp + wc);
    return PEOPLE.map((p) => ({ ...p, score: Math.round(((wp * p.prod + wc * p.comm) / (5 * total)) * 100) })).sort(
      (a, b) => b.score - a.score,
    );
  }, [wp, wc]);
  const pos = new Map(ranked.map((r, i) => [r.name, i]));

  return (
    <div className="grid gap-6">
      <div className="space-y-4">
        {[
          { label: "Production track record", v: wp, set: setWp },
          { label: "Explains things to borrowers", v: wc, set: setWc },
        ].map((s) => (
          <label key={s.label} className="block">
            <span className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="text-white/90">{s.label}</span>
              <span className="font-mono text-[11px] tabular-nums text-white/60">{Math.round((s.v / Math.max(1, wp + wc)) * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={10}
              value={s.v}
              onChange={(e) => s.set(Number(e.target.value))}
              aria-label={`Weight for ${s.label}`}
              className="range range-dark mt-1.5 w-full"
              style={{ "--fill": `${s.v * 10}%` } as React.CSSProperties}
            />
          </label>
        ))}
        <p className="text-xs text-white/45">Drag either slider. Try putting communication first.</p>
      </div>
      <div className="relative" style={{ height: PEOPLE.length * ROW }}>
        {PEOPLE.map((p) => {
          const i = pos.get(p.name)!;
          const r = ranked[i];
          return (
            <div
              key={p.name}
              className={cx(
                "absolute inset-x-0 flex items-center gap-2 rounded-xl px-2 transition-transform min-[400px]:gap-3 min-[400px]:px-3 duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                i === 0 ? "bg-white/[0.07]" : "",
              )}
              style={{ transform: `translateY(${i * ROW}px)`, height: ROW - 6 }}
            >
              <span className="w-5 font-mono text-[11px] text-white/40">{i + 1}</span>
              <span className="min-w-0 flex-1 whitespace-nowrap text-[13px] text-white min-[400px]:text-sm">{p.name}</span>
              <span className="hidden h-1 w-20 shrink-0 overflow-hidden rounded-full bg-white/[0.1] lg:block">
                <span className="block h-full rounded-full bg-burgundy-bright transition-[width] duration-500" style={{ width: `${r.score}%` }} />
              </span>
              <span className="w-7 text-right font-mono text-xs tabular-nums text-white">{r.score}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

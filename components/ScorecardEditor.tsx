"use client";

import { useState } from "react";
import { weightPercentages } from "@/lib/scoring";
import type { RoleDTO, Scorecard } from "@/lib/types";
import { Button, Card, ErrorNote } from "./ui";

const input =
  "w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-brand";

function nextId(prefix: string, ids: string[]) {
  const n = Math.max(0, ...ids.map((x) => Number(x.replace(/\D/g, "")) || 0)) + 1;
  return `${prefix}${n}`;
}

export default function ScorecardEditor({
  role,
  onSave,
  onGoToCandidates,
}: {
  role: RoleDTO;
  onSave: (card: Scorecard, title?: string) => Promise<void>;
  onGoToCandidates: () => void;
}) {
  const [card, setCard] = useState<Scorecard>(role.scorecard);
  const [title, setTitle] = useState(role.title);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kw, setKw] = useState("");
  const pct = weightPercentages(card);
  const dirty = JSON.stringify(card) !== JSON.stringify(role.scorecard) || title !== role.title;

  const set = (next: Partial<Scorecard>) => {
    setCard({ ...card, ...next });
    setSaved(false);
  };

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave(card, title);
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="space-y-5">
        <Card className="p-5">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Role title</label>
          <input className={input + " mt-1 text-base font-medium"} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">Must-haves (knockouts)</h3>
              <p className="text-sm text-slate-500">Pass/fail. Missing one sends a candidate to Declined, with the reason shown.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => set({ knockouts: [...card.knockouts, { id: nextId("k", card.knockouts.map((k) => k.id)), label: "", description: "" }] })}
            >
              + Add
            </Button>
          </div>
          <div className="mt-3 space-y-3">
            {card.knockouts.length === 0 && <p className="text-sm text-slate-400">No must-haves. Everyone is scored.</p>}
            {card.knockouts.map((k, i) => (
              <div key={k.id} className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-start">
                <input
                  className={input + " font-medium"}
                  placeholder="e.g. Active NMLS license"
                  value={k.label}
                  onChange={(e) => set({ knockouts: card.knockouts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                />
                <input
                  className={input}
                  placeholder="What counts as evidence"
                  value={k.description}
                  onChange={(e) => set({ knockouts: card.knockouts.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })}
                />
                <Button size="sm" variant="ghost" onClick={() => set({ knockouts: card.knockouts.filter((_, j) => j !== i) })}>
                  ✕
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">Weighted criteria</h3>
              <p className="text-sm text-slate-500">Scored 0–5 from evidence in the resume. Weights decide what matters most.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                set({ criteria: [...card.criteria, { id: nextId("c", card.criteria.map((c) => c.id)), label: "", description: "", weight: 5 }] })
              }
            >
              + Add
            </Button>
          </div>
          <div className="mt-3 space-y-4">
            {card.criteria.map((c, i) => (
              <div key={c.id} className="rounded-lg border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center gap-2">
                  <input
                    className={input + " font-medium"}
                    value={c.label}
                    placeholder="Criterion"
                    onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                  />
                  <Button size="sm" variant="ghost" onClick={() => set({ criteria: card.criteria.filter((_, j) => j !== i) })} disabled={card.criteria.length <= 1}>
                    ✕
                  </Button>
                </div>
                <textarea
                  className={input + " mt-2 h-16 resize-y"}
                  value={c.description}
                  placeholder="What strong evidence looks like"
                  onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })}
                />
                <div className="mt-2 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={c.weight}
                    className="flex-1 accent-[var(--color-brand)]"
                    onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)) })}
                  />
                  <span className="w-12 text-right text-sm tabular-nums text-slate-600">{pct[c.id]}%</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">Nice-to-haves</h3>
              <p className="text-sm text-slate-500">Small bonus (up to +5 points). Never a filter.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => set({ niceToHaves: [...card.niceToHaves, { id: nextId("n", card.niceToHaves.map((n) => n.id)), label: "" }] })}
            >
              + Add
            </Button>
          </div>
          <div className="mt-3 space-y-2">
            {card.niceToHaves.map((n, i) => (
              <div key={n.id} className="flex gap-2">
                <input
                  className={input}
                  value={n.label}
                  onChange={(e) => set({ niceToHaves: card.niceToHaves.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                />
                <Button size="sm" variant="ghost" onClick={() => set({ niceToHaves: card.niceToHaves.filter((_, j) => j !== i) })}>
                  ✕
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">ATS keywords</h3>
          <p className="text-sm text-slate-500">Only used for the “what a keyword filter would do” comparison. Never for scoring.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {card.keywords.map((k) => (
              <span key={k} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">
                {k}
                <button className="text-slate-400 hover:text-slate-700" onClick={() => set({ keywords: card.keywords.filter((x) => x !== k) })}>
                  ×
                </button>
              </span>
            ))}
            <input
              className="rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs outline-none focus:border-brand"
              placeholder="+ keyword"
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && kw.trim()) {
                  set({ keywords: [...new Set([...card.keywords, kw.trim()])] });
                  setKw("");
                }
              }}
            />
          </div>
        </Card>
      </div>

      <aside className="lg:sticky lg:top-20 space-y-3">
        <Card className="p-5">
          <h3 className="font-semibold">Intake checklist</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            <li>✓ Must-haves are truly required (licences, legal requirements)</li>
            <li>✓ Criteria describe what <i>strong</i> looks like</li>
            <li>✓ Weights reflect what the hiring manager said matters</li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Changing must-haves or criteria re-screens existing candidates (cached, so only what changed costs a model call).
            Changing weights never does.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={save} loading={saving} disabled={!dirty}>
              {saved && !dirty ? "Saved ✓" : "Save scorecard"}
            </Button>
            <Button variant="secondary" onClick={onGoToCandidates}>
              Go to candidates →
            </Button>
          </div>
          <div className="mt-3">
            <ErrorNote message={error} />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Original job description</h3>
          <pre className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap font-sans text-xs text-slate-600 scrollbar-thin">{role.jd}</pre>
        </Card>
      </aside>
    </div>
  );
}

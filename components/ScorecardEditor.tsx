"use client";

import { useState } from "react";
import { weightPercentages } from "@/lib/scoring";
import type { RoleDTO, Scorecard } from "@/lib/types";
import { Button, Card, ErrorNote } from "./ui";
import { ArrowRight, Cross } from "@/components/icons";

const input =
  "w-full rounded-xl border border-rule bg-white px-3 py-2 text-sm outline-none transition placeholder:text-secondary/50 focus:border-signal focus:shadow-[0_0_0_3px_rgba(109,0,26,.1)]";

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
    <div className="row-in mt-5 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <Card className="p-5">
          <label htmlFor="role-title" className="label text-[0.68rem] text-secondary">Job title</label>
          <input id="role-title" className={input + " mt-2 text-base font-medium"} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Must-haves</h3>
              <p className="text-sm text-secondary">Yes-or-no essentials. Clearly missing one is the only way someone is declined, and the reason is always shown.</p>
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
            {card.knockouts.length === 0 && <p className="text-sm text-secondary">No must-haves. Everyone is scored.</p>}
            {card.knockouts.map((k, i) => (
              <div key={k.id} className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-start">
                <input
                  className={input + " font-medium"}
                  placeholder="e.g. Active NMLS license"
                  aria-label="Must-have"
                  value={k.label}
                  onChange={(e) => set({ knockouts: card.knockouts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                />
                <input
                  className={input}
                  placeholder="What counts as evidence"
                  aria-label="What counts as evidence for this must-have"
                  value={k.description}
                  onChange={(e) => set({ knockouts: card.knockouts.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })}
                />
                <Button size="sm" variant="ghost" aria-label={`Remove must-have ${k.label || i + 1}`} onClick={() => set({ knockouts: card.knockouts.filter((_, j) => j !== i) })}>
                  <Cross size={14} />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">What we score</h3>
              <p className="text-sm text-secondary">Each is scored 0 to 5 from what the resume actually says. The weight is how much it counts.</p>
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
              <div key={c.id} className="rounded-2xl border border-rule/80 bg-paper/60 p-4 transition focus-within:border-signal/40 focus-within:bg-white">
                <div className="flex items-center gap-2">
                  <input
                    className={input + " font-medium"}
                    value={c.label}
                    placeholder="Criterion"
                    aria-label="Criterion"
                    onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                  />
                  <Button size="sm" variant="ghost" aria-label={`Remove criterion ${c.label || i + 1}`} onClick={() => set({ criteria: card.criteria.filter((_, j) => j !== i) })} disabled={card.criteria.length <= 1}>
                    <Cross size={14} />
                  </Button>
                </div>
                <textarea
                  className={input + " mt-2 h-16 resize-y"}
                  value={c.description}
                  placeholder="What strong evidence looks like"
                  aria-label="What strong evidence looks like"
                  onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })}
                />
                <div className="mt-2 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={c.weight}
                    aria-label={`Weight for ${c.label || "this criterion"}`}
                    className="range flex-1"
                    style={{ "--fill": `${c.weight * 10}%` } as React.CSSProperties}
                    onChange={(e) => set({ criteria: card.criteria.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)) })}
                  />
                  <span className="w-12 text-right font-mono text-xs tabular-nums text-secondary">{pct[c.id]}%</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Nice-to-haves</h3>
              <p className="text-sm text-secondary">A small bonus (up to 5 points). Never used to rule anyone out.</p>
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
                  placeholder="e.g. Bilingual (Spanish)"
                  aria-label="Nice-to-have"
                  onChange={(e) => set({ niceToHaves: card.niceToHaves.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                />
                <Button size="sm" variant="ghost" aria-label={`Remove nice-to-have ${n.label || i + 1}`} onClick={() => set({ niceToHaves: card.niceToHaves.filter((_, j) => j !== i) })}>
                  <Cross size={14} />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-lg font-semibold tracking-tight">Keywords</h3>
          <p className="text-sm text-secondary">Only used to show what an old-style keyword filter would have done. Never used for scoring.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {card.keywords.map((k) => (
              <span key={k} className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2.5 py-1 text-xs">
                {k}
                <button type="button" aria-label={`Remove ${k}`} className="text-secondary/70 hover:text-secondary" onClick={() => set({ keywords: card.keywords.filter((x) => x !== k) })}>
                  ×
                </button>
              </span>
            ))}
            <input
              className="rounded-full border border-dashed border-rule px-2.5 py-0.5 text-xs outline-none focus:border-brand"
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
          <h3 className="text-lg font-semibold tracking-tight">Before you save, check</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-secondary">
            <li>✓ Must-haves are truly required (licences, legal requirements)</li>
            <li>✓ Each scored item describes what <i>strong</i> looks like</li>
            <li>✓ Weights reflect what the hiring manager said matters</li>
          </ul>
          <p className="mt-3 text-xs text-secondary">
            If resumes are already in, saving re-checks them against the new version.
            Changing weights never does.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={save} loading={saving} disabled={!dirty}>
              {saved && !dirty ? "Saved ✓" : "Save changes"}
            </Button>
            <Button variant="secondary" onClick={onGoToCandidates}>
              Go to the shortlist <ArrowRight size={14} />
            </Button>
          </div>
          <div className="mt-3">
            <ErrorNote message={error} />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="label text-[0.68rem] text-secondary">Original job description</h3>
          <pre className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap font-sans text-xs text-secondary scrollbar-thin">{role.jd}</pre>
        </Card>
      </aside>
    </div>
  );
}

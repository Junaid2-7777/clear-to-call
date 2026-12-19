"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/client";
import { hasSalary, inclusiveCheck } from "@/lib/inclusive";
import platforms from "@/data/platforms.json";
import type { Posting, PostingInputs, RoleDTO } from "@/lib/types";
import { Button, Card, CopyButton, ErrorNote, Pill, cx } from "./ui";

const field =
  "w-full rounded-xl border border-rule bg-white px-3 py-2 text-sm outline-none transition placeholder:text-secondary/50 focus:border-signal focus:shadow-[0_0_0_3px_rgba(109,0,26,.1)]";

export function postingText(p: Posting) {
  const list = (xs: string[]) => xs.map((x) => `• ${x}`).join("\n");
  return [
    p.title,
    "",
    p.hook,
    "",
    "About the role",
    p.about,
    "",
    "What you'll do",
    list(p.responsibilities),
    "",
    "What you need",
    list(p.mustHaves),
    ...(p.niceToHaves.length ? ["", "Nice to have", list(p.niceToHaves)] : []),
    ...(p.compensation ? ["", "Compensation", p.compensation] : []),
    ...(p.benefits.length ? ["", "Benefits", list(p.benefits)] : []),
    "",
    "How to apply",
    p.howToApply,
    "",
    p.eeo,
  ].join("\n");
}

const VARIANTS: { key: keyof Posting["variants"]; label: string; limit: number }[] = [
  { key: "linkedin", label: "LinkedIn post", limit: 3000 },
  { key: "indeed", label: "Indeed listing", limit: 10000 },
  { key: "instagram", label: "Instagram", limit: 2200 },
  { key: "x", label: "X", limit: 280 },
  { key: "whatsapp", label: "WhatsApp", limit: 1000 },
];

export default function PostingView({ role, onUpdated }: { role: RoleDTO; onUpdated: (p: Posting) => void }) {
  const p = role.posting;
  const [inputs, setInputs] = useState<PostingInputs>(
    p?.inputs ?? { company: "", location: "", workplace: "", salary: "", applyUrl: "", region: "us" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [variant, setVariant] = useState<keyof Posting["variants"]>("linkedin");

  const full = p ? postingText(p) : "";
  const findings = useMemo(() => {
    const fromJd = inclusiveCheck(role.jd).map((f) => ({ ...f, where: "your JD" }));
    const fromPost = p ? inclusiveCheck(full).map((f) => ({ ...f, where: "the posting" })) : [];
    return [...fromJd, ...fromPost];
  }, [role.jd, p, full]);
  const payMissing = !hasSalary(role.jd) && !inputs.salary && !p?.compensation;

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const { posting } = await api<{ posting: Posting }>(`/api/roles/${role._id}/posting`, {
        method: "POST",
        body: JSON.stringify(inputs),
      });
      onUpdated(posting);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof PostingInputs, v: string) => setInputs({ ...inputs, [k]: v });

  return (
    <div className="row-in mt-5 grid items-start gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4 lg:sticky lg:top-20">
        <Card className="p-5 space-y-3">
          <div>
            <h3 className="font-semibold">Posting details</h3>
            <p className="text-xs text-secondary">Optional. Anything blank is left out, never invented.</p>
          </div>
          <label className="block text-xs font-medium text-secondary">
            Company
            <input className={field + " mt-1"} value={inputs.company} onChange={(e) => set("company", e.target.value)} />
          </label>
          <label className="block text-xs font-medium text-secondary">
            Location
            <input className={field + " mt-1"} value={inputs.location} placeholder="Dallas, TX" onChange={(e) => set("location", e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-medium text-secondary">
              Workplace
              <select className={field + " mt-1"} value={inputs.workplace} onChange={(e) => set("workplace", e.target.value)}>
                <option value="">—</option>
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-secondary">
              Hiring in
              <select className={field + " mt-1"} value={inputs.region} onChange={(e) => set("region", e.target.value)}>
                <option value="us">United States</option>
                <option value="india">India</option>
                <option value="global">Global / remote</option>
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-secondary">
            Pay range
            <input className={field + " mt-1"} value={inputs.salary} placeholder="$60k–$75k base + commission" onChange={(e) => set("salary", e.target.value)} />
          </label>
          <label className="block text-xs font-medium text-secondary">
            Apply link
            <input className={field + " mt-1"} value={inputs.applyUrl} placeholder="https://…" onChange={(e) => set("applyUrl", e.target.value)} />
          </label>
          <Button onClick={generate} loading={busy} className="w-full">
            {busy ? "Writing posting…" : p ? "Regenerate posting" : "Generate posting"}
          </Button>
          <ErrorNote message={error} />
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold text-sm">Pre-publish checks</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {payMissing ? (
              <li className="rounded-xl bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-200/70">
                <b>No pay range.</b> Several US states (e.g. CA, CO, NY, WA) require one in job postings, and postings with
                pay ranges tend to attract more applicants.
              </li>
            ) : (
              <li className="text-signal">✓ Pay range included</li>
            )}
            {findings.length === 0 ? (
              <li className="text-signal">✓ No exclusionary or coded language found</li>
            ) : (
              findings.map((f, i) => (
                <li key={i} className="rounded-xl bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-200/70">
                  “<b>{f.term}</b>” in {f.where} → try <i>{f.suggestion}</i>
                  <span className="block text-xs opacity-70">…{f.context}…</span>
                </li>
              ))
            )}
            {p?.missingInfo.map((m, i) => (
              <li key={`m${i}`} className="rounded-xl bg-paper p-3 text-secondary">
                Add before publishing: {m}
              </li>
            ))}
          </ul>
        </Card>
      </aside>

      {!p ? (
        <Card className="relative overflow-hidden p-10 text-center">
          <div aria-hidden className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,#000,transparent_70%)]" />
          <div className="relative">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-wash text-2xl text-signal" aria-hidden>✎</div>
          <h3 className="font-semibold">Turn this role into a ready-to-publish job post</h3>
          <p className="mt-1 text-sm text-secondary max-w-md mx-auto">
            Built from the same scorecard you screen with, so the post asks for exactly what you&apos;ll look for. You also
            get a version for each platform and where to post it.
          </p>
          <Button onClick={generate} loading={busy} className="mt-5">
            Generate posting
          </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5 min-w-0">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="label text-[0.68rem] text-signal">Ready to publish</p>
                <h2 className="display mt-1 text-2xl">{p.title}</h2>
              </div>
              <CopyButton text={full} label="Copy posting" />
            </div>
            <p className="mt-3 text-secondary font-medium">{p.hook}</p>
            <p className="mt-3 text-sm text-secondary">{p.about}</p>
            <div className="mt-4 grid md:grid-cols-2 gap-5 text-sm">
              <div>
                <h4 className="font-semibold">What you&apos;ll do</h4>
                <ul className="mt-1.5 list-disc pl-5 space-y-1 text-secondary">
                  {p.responsibilities.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold">What you need</h4>
                <ul className="mt-1.5 list-disc pl-5 space-y-1 text-secondary">
                  {p.mustHaves.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                {p.niceToHaves.length > 0 && (
                  <>
                    <h4 className="mt-3 font-semibold">Nice to have</h4>
                    <ul className="mt-1.5 list-disc pl-5 space-y-1 text-secondary">
                      {p.niceToHaves.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
            <div className="mt-4 grid md:grid-cols-2 gap-5 text-sm">
              {p.compensation && (
                <div>
                  <h4 className="font-semibold">Compensation</h4>
                  <p className="mt-1 text-secondary">{p.compensation}</p>
                </div>
              )}
              {p.benefits.length > 0 && (
                <div>
                  <h4 className="font-semibold">Benefits</h4>
                  <p className="mt-1 text-secondary">{p.benefits.join(" · ")}</p>
                </div>
              )}
            </div>
            <p className="mt-4 text-sm">
              <b>How to apply:</b> {p.howToApply}
            </p>
            <p className="mt-3 text-xs text-secondary">{p.eeo}</p>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold">Where to post it</h3>
            <p className="text-sm text-secondary">Chosen from a curated catalog of real platforms, ranked for this role.</p>
            <div className="mt-4 grid md:grid-cols-2 gap-3">
              {p.platformPicks.map((pick, i) => {
                const meta = platforms.find((x) => x.id === pick.platformId);
                if (!meta) return null;
                return (
                  <div key={pick.platformId} className="rounded-2xl border border-rule/80 p-4 transition hover:border-signal/30 hover:shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        <span className="mr-1.5 text-secondary/70">{i + 1}.</span>
                        {meta.url ? (
                          <a href={meta.url} target="_blank" rel="noreferrer" className="hover:underline">
                            {meta.name} ↗
                          </a>
                        ) : (
                          meta.name
                        )}
                      </span>
                      <Pill className={cx(meta.cost === "free" ? "bg-burgundy-100 text-burgundy" : meta.cost === "paid" ? "bg-black/[0.06] text-secondary" : "bg-black/[0.03] text-ink ring-1 ring-black/10")}>
                        {meta.cost}
                      </Pill>
                    </div>
                    <p className="mt-1.5 text-sm text-secondary">{pick.why}</p>
                    <p className="mt-1.5 text-xs text-secondary">
                      <b>Tip:</b> {pick.tip}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">Platform-ready versions</h3>
              <div className="flex flex-wrap rounded-full bg-ink/5 p-1">
                {VARIANTS.map((v) => (
                  <button
                    key={v.key}
                    onClick={() => setVariant(v.key)}
                    type="button"
                    className={cx("rounded-full px-3 py-1 text-xs font-medium transition", variant === v.key ? "bg-white shadow-sm" : "text-secondary hover:text-ink")}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-paper/70 p-5 font-sans text-sm leading-relaxed text-ink/90 ring-1 ring-rule/60">{p.variants[variant]}</pre>
            <div className="mt-3 flex items-center justify-between text-xs text-secondary">
              <span>
                {p.variants[variant].length} characters
                {p.variants[variant].length > (VARIANTS.find((v) => v.key === variant)?.limit ?? 1e9) && (
                  <span className="ml-2 text-rose-600">over the platform limit</span>
                )}
              </span>
              <div className="flex gap-2">
                {variant === "linkedin" && (
                  <a
                    className="inline-flex h-9 items-center rounded-full border border-rule bg-white px-4 text-sm font-medium text-ink transition hover:border-signal/40 hover:text-signal"
                    href="https://www.linkedin.com/feed/?shareActive=true"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open LinkedIn ↗
                  </a>
                )}
                {variant === "x" && (
                  <a
                    className="inline-flex h-9 items-center rounded-full border border-rule bg-white px-4 text-sm font-medium text-ink transition hover:border-signal/40 hover:text-signal"
                    href={`https://x.com/intent/post?text=${encodeURIComponent(p.variants.x)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Post on X ↗
                  </a>
                )}
                {variant === "whatsapp" && (
                  <a
                    className="inline-flex h-9 items-center rounded-full border border-rule bg-white px-4 text-sm font-medium text-ink transition hover:border-signal/40 hover:text-signal"
                    href={`https://wa.me/?text=${encodeURIComponent(p.variants.whatsapp)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Share on WhatsApp ↗
                  </a>
                )}
                <CopyButton text={p.variants[variant]} />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

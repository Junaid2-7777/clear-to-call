"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Card, ErrorNote } from "@/components/ui";
import { PRESETS } from "@/data/presets";
import { api, rememberRole, type SavedRole } from "@/lib/client";
import type { RoleDTO } from "@/lib/types";

const STEPS = [
  { n: "1", title: "Intake", text: "The JD becomes a scorecard you control: must-haves, weighted criteria, nice-to-haves." },
  { n: "2", title: "Screen", text: "Resumes are anonymised, then judged against the scorecard. Every reason must quote the resume." },
  { n: "3", title: "Shortlist", text: "Clear to Call, Conditional, Refer, Declined. Drag a weight and the ranking updates instantly." },
  { n: "4", title: "Act", text: "Tailored phone-screen questions, plus a ready-to-publish job post for every platform." },
];

export default function Home() {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState<"demo" | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Roles this browser created, from localStorage (no accounts: the public demo has no login).
  const savedRaw = useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem("ctc.myRoles") ?? "[]",
    () => "[]",
  );
  const saved = useMemo<SavedRole[]>(() => {
    try {
      return JSON.parse(savedRaw);
    } catch {
      return [];
    }
  }, [savedRaw]);

  async function tryDemo() {
    setBusy("demo");
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/demo", { method: "POST", body: JSON.stringify({}) });
      rememberRole({ id, title: "Mortgage Loan Officer (demo)", at: new Date().toISOString() });
      router.push(`/roles/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  async function createRole() {
    setBusy("new");
    setError(null);
    try {
      const { role } = await api<{ role: RoleDTO }>("/api/roles", { method: "POST", body: JSON.stringify({ jd }) });
      rememberRole({ id: role._id, title: role.title, at: role.createdAt });
      router.push(`/roles/${role._id}?tab=scorecard`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
      <section className="grid lg:grid-cols-[1.1fr_1fr] gap-10 items-start">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
            AI recruiting agent · built for teams drowning in resumes
          </p>
          <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Know who to call first, <span className="text-brand">and why.</span>
          </h1>
          <p className="mt-4 text-lg text-slate-600 max-w-xl">
            In mortgage, the best two words are <em>clear to close</em>. Clear to Call underwrites your applicants the same
            way: checked against your must-haves, every reason backed by a quote from the resume, and the exact questions
            to ask on the call.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={tryDemo} loading={busy === "demo"} className="h-11 px-5">
              Try the demo role →
            </Button>
            <a href="#new" className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-slate-700 hover:bg-white">
              Start your own role
            </a>
          </div>
          <p className="mt-2 text-xs text-slate-500">Demo: Mortgage Loan Officer (NMLS required), 20 fictional resumes, already screened.</p>
          <div className="mt-4">
            <ErrorNote message={error} />
          </div>

          <div className="mt-10 grid sm:grid-cols-2 gap-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-xl bg-white border border-slate-200 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white text-xs">{s.n}</span>
                  {s.title}
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>

        <Card className="p-5 sm:p-6" >
          <div id="new" className="scroll-mt-20">
            <h2 className="font-semibold text-lg">Start a new role</h2>
            <p className="text-sm text-slate-500 mt-1">Paste a job description, or start from an example.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setJd(p.jd)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:border-brand hover:text-brand"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the job description here…"
              className="mt-3 h-72 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm outline-none focus:border-brand focus:bg-white"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">The agent drafts a scorecard in ~20 seconds. You can edit it.</span>
              <Button onClick={createRole} loading={busy === "new"} disabled={jd.trim().length < 80}>
                {busy === "new" ? "Drafting scorecard…" : "Draft scorecard"}
              </Button>
            </div>
          </div>
          {saved.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your recent roles</h3>
              <ul className="mt-2 space-y-1">
                {saved.map((r) => (
                  <li key={r.id}>
                    <Link href={`/roles/${r.id}`} className="text-sm text-brand hover:underline">
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}

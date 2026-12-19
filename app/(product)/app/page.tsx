"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DemoButton from "@/components/site/DemoButton";
import { ErrorNote } from "@/components/ui";
import { PRESETS } from "@/data/presets";
import { api, rememberRole, type SavedRole } from "@/lib/client";
import { cx } from "@/lib/cx";
import type { RoleDTO } from "@/lib/types";

const MIN_JD = 80;
const DRAFT_MESSAGES = ["Reading the job description…", "Picking out the must-haves…", "Deciding what matters most…", "Almost there…"];

export default function AppHome() {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Jobs this browser created (no accounts: the public app has no login).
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

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setMsg((m) => Math.min(m + 1, DRAFT_MESSAGES.length - 1)), 4500);
    return () => clearInterval(id);
  }, [busy]);

  async function createRole() {
    setBusy(true);
    setMsg(0);
    setError(null);
    try {
      const { role } = await api<{ role: RoleDTO }>("/api/roles", { method: "POST", body: JSON.stringify({ jd }) });
      rememberRole({ id: role._id, title: role.title, at: role.createdAt });
      router.push(`/app/roles/${role._id}?tab=scorecard&new=1`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const tooShort = jd.trim().length < MIN_JD;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="label text-signal">Start here</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">What would you like to do?</h1>
      <p className="mt-3 max-w-2xl text-lg text-secondary">
        Pick one. You can come back to this page any time from <b className="text-ink">My jobs</b> at the top.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        {/* Demo */}
        <section className="on-dark flex flex-col rounded-3xl bg-night p-7 text-paper sm:p-9">
          <span className="label w-fit rounded-full bg-mint/15 px-3 py-1 text-mint">Quickest · about 10 seconds</span>
          <h2 className="mt-5 text-3xl font-semibold tracking-tight">See it working</h2>
          <p className="mt-3 text-lg leading-relaxed text-paper/75">
            Open a sample job, a mortgage loan officer in Dallas, with <b className="text-paper">20 fictional resumes</b>{" "}
            already sorted. Click around freely: it&apos;s your own copy, so nothing can break.
          </p>
          <ul className="mt-6 space-y-2.5 text-paper/80">
            {["See who to call first, and why", "Open anyone to see the proof", "Drag a slider to change what matters"].map(
              (t) => (
                <li key={t} className="flex gap-3">
                  <span className="text-mint" aria-hidden>
                    ✓
                  </span>
                  {t}
                </li>
              ),
            )}
          </ul>
          <div className="mt-auto pt-9">
            <DemoButton>Open the sample job</DemoButton>
          </div>
        </section>

        {/* Own job */}
        <section className="rounded-3xl border border-rule bg-white p-7 sm:p-9">
          <h2 className="text-3xl font-semibold tracking-tight">Screen for my own job</h2>
          <ol className="mt-4 grid gap-2 text-sm text-secondary sm:grid-cols-3">
            {["Paste the job description", "Check the checklist we draft", "Add your resumes"].map((t, i) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-wash text-xs font-semibold text-signal">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>

          <label htmlFor="jd" className="mt-7 block font-medium">
            Job description
          </label>
          <textarea
            id="jd"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            disabled={busy}
            placeholder="Paste the whole job description here: the title, what the person will do, and what they need to have."
            className="mt-2 h-56 w-full resize-y rounded-2xl border border-rule bg-paper/50 p-4 text-[15px] leading-relaxed outline-none transition focus:border-signal focus:bg-white disabled:opacity-60"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-secondary">No job description handy? Use an example:</span>
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                disabled={busy}
                onClick={() => setJd(p.jd)}
                className="rounded-full border border-rule bg-white px-3 py-1 font-medium text-ink transition hover:border-signal hover:text-signal"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={createRole}
              disabled={busy || tooShort}
              className={cx(
                "inline-flex h-14 items-center gap-3 rounded-full px-7 text-base font-semibold transition",
                "bg-signal text-paper hover:bg-signal-dark disabled:cursor-not-allowed disabled:bg-signal/40",
              )}
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
                  {DRAFT_MESSAGES[msg]}
                </>
              ) : (
                <>
                  Create my checklist <span aria-hidden>→</span>
                </>
              )}
            </button>
            <span className="text-sm text-secondary" aria-live="polite">
              {busy
                ? "This takes about 20 seconds."
                : tooShort
                  ? jd.trim()
                    ? "Paste a little more of the job description."
                    : "Takes about 20 seconds. You can edit everything after."
                  : "Ready when you are."}
            </span>
          </div>
          <div className="mt-4">
            <ErrorNote message={error} />
          </div>
        </section>
      </div>

      {saved.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Pick up where you left off</h2>
          <ul className="mt-4 divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-white">
            {saved.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/app/roles/${r.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-wash/50"
                >
                  <span className="font-medium">{r.title}</span>
                  <span className="flex items-center gap-4 text-sm text-secondary">
                    <span className="hidden sm:inline">{new Date(r.at).toLocaleDateString()}</span>
                    <span className="text-signal">Open →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-wash px-6 py-5">
        <p>
          <b>Not sure where to start?</b> <span className="text-secondary">The guide shows every screen in two minutes.</span>
        </p>
        <Link href="/guide" className="font-semibold text-signal hover:underline">
          Read the guide →
        </Link>
      </div>
    </div>
  );
}

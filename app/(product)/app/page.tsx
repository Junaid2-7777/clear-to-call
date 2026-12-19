"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DemoButton from "@/components/site/DemoButton";
import Silk from "@/components/site/Silk";
import { ArrowRight } from "@/components/icons";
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

  const jdLen = jd.trim().length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="label text-secondary">Start here</p>
      <h1 className="display mt-4 text-[2.6rem] sm:text-6xl">
        What would you like to do?
      </h1>
      <p className="text-pretty mt-4 max-w-2xl text-lg text-secondary">
        Pick one. You can come back here any time from <b className="font-semibold text-ink">My jobs</b> at the top.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        {/* Demo */}
        <section className="on-dark relative isolate flex flex-col overflow-hidden rounded-[28px] bg-black p-6 text-white sm:p-9">
          <Silk className="absolute inset-0 -z-20" angle={0.5} scale={1.4} />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,.8))]" />
          <span className="label text-white/70">Quickest · about 10 seconds</span>
          <h2 className="display mt-6 text-4xl">
            See it working
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-white/80">
            Open a sample job, a mortgage loan officer in Dallas, with <b className="text-white">20 fictional resumes</b>{" "}
            already sorted. It&apos;s your own copy, so click anything.
          </p>

          {/* mini preview */}
          <div aria-hidden className="relative mt-7 space-y-2">
            {[
              ["Maria Gonzalez", 100, "Clear to Call", "bg-burgundy text-white"],
              ["Priya Patel", 94, "Clear to Call", "bg-burgundy text-white"],
              ["Dolores Washington", 68, "Conditional", "bg-burgundy-100 text-burgundy"],
            ].map(([n, sc, t, c], i) => (
              <div
                key={n as string}
                className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-black"
              >
                <span className="w-4 font-mono text-[11px] text-black/45">{i === 2 ? 8 : i + 1}</span>
                <span className="min-w-0 flex-1 whitespace-nowrap text-[13px] min-[400px]:text-sm">{n}</span>
                <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold min-[400px]:inline ${c}`}>{t}</span>
                <span className="w-7 text-right font-mono text-xs">{sc}</span>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-9">
            <DemoButton variant="light">Open the sample job</DemoButton>
          </div>
        </section>

        {/* Own job */}
        <section className="lift rounded-[28px] border border-rule/80 bg-white p-7 sm:p-9">
          <h2 className="display text-4xl">Screen for my own job</h2>
          <ol className="mt-5 grid gap-2 text-sm text-secondary sm:grid-cols-3">
            {["Paste the job description", "Check the checklist we draft", "Add your resumes"].map((t, i) => (
              <li key={t} className="flex items-center gap-2.5 rounded-xl bg-paper/70 px-3 py-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-signal font-mono text-[11px] font-semibold text-paper">
                  {i + 1}
                </span>
                <span className="leading-tight">{t}</span>
              </li>
            ))}
          </ol>

          <div className="mt-7 flex items-baseline justify-between gap-3">
            <label htmlFor="jd" className="font-medium">
              Job description
            </label>
            <span className={cx("font-mono text-xs tabular-nums", tooShort ? "text-secondary" : "text-signal")}>
              {tooShort ? `${jdLen} / ${MIN_JD} characters` : "Enough to work with"}
            </span>
          </div>
          <div className="relative mt-2">
            <textarea
              id="jd"
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              disabled={busy}
              placeholder="Paste the whole job description here: the title, what the person will do, and what they need to have."
              className="h-56 w-full resize-y rounded-2xl border border-rule bg-paper/40 p-4 text-[15px] leading-relaxed outline-none transition placeholder:text-secondary/60 focus:border-signal focus:bg-white focus:shadow-[0_0_0_4px_rgba(109,0,26,.1)] disabled:opacity-60"
            />
            <div className="pointer-events-none absolute inset-x-4 bottom-3 h-0.5 overflow-hidden rounded-full bg-ink/[0.04]">
              <div
                className="h-full rounded-full bg-signal transition-[width] duration-300"
                style={{ width: `${Math.min(100, (jdLen / MIN_JD) * 100)}%` }}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-secondary">No job description handy? Try:</span>
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                disabled={busy}
                onClick={() => setJd(p.jd)}
                className={cx(
                  "rounded-full border px-3 py-1 font-medium transition",
                  jd === p.jd ? "border-signal bg-wash text-signal" : "border-rule bg-white text-ink hover:border-signal hover:text-signal",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={createRole}
              disabled={busy || tooShort}
              className={cx(
                "group inline-flex h-14 items-center gap-3 rounded-full px-7 text-base font-semibold transition",
                "btn-primary disabled:cursor-not-allowed disabled:bg-burgundy/35 disabled:shadow-none",
              )}
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
                  {DRAFT_MESSAGES[msg]}
                </>
              ) : (
                <>
                  Create my checklist{" "}
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5 group-disabled:translate-x-0" />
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
        <section className="mt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">Pick up where you left off</h2>
            <span className="label text-secondary">
              {saved.length} job{saved.length === 1 ? "" : "s"} in this browser
            </span>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/app/roles/${r.id}`}
                  className="lift group flex h-full items-center justify-between gap-4 rounded-2xl border border-rule/80 bg-white px-5 py-4 transition hover:-translate-y-0.5 hover:border-signal/40"
                >
                  <span className="min-w-0">
                    <span className="block break-words font-medium">{r.title}</span>
                    <span className="mt-0.5 block text-xs text-secondary">{new Date(r.at).toLocaleDateString()}</span>
                  </span>
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-wash text-signal transition group-hover:bg-signal group-hover:text-paper"
                  >
                    <ArrowRight size={15} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rule bg-white px-6 py-5">
        <p>
          <b>Not sure where to start?</b> <span className="text-secondary">The guide shows every screen in two minutes.</span>
        </p>
        <Link href="/guide" className="group inline-flex items-center gap-1.5 font-semibold text-signal">
          Read the guide <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

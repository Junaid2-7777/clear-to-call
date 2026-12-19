"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, pool, rememberRole, streamScreening } from "@/lib/client";
import { rankPool } from "@/lib/scoring";
import type { CandidateDTO, RoleDTO, Scorecard } from "@/lib/types";
import { Button, cx, ErrorNote, Spinner } from "./ui";
import { displayName } from "./Shortlist";
import FirstVisitTip from "./FirstVisitTip";
import ScorecardEditor from "./ScorecardEditor";
import Shortlist from "./Shortlist";
import UploadPanel, { type UploadItem } from "./UploadPanel";
import WeightPanel from "./WeightPanel";
import CandidateDrawer from "./CandidateDrawer";
import InsightsBanner from "./InsightsBanner";
import PostingView from "./PostingView";

type Tab = "candidates" | "scorecard" | "posting";
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // matches lib/parse.ts (Vercel caps request bodies at 4.5 MB)

export default function RoleWorkspace({ id }: { id: string }) {
  const search = useSearchParams();
  const initialTab = search.get("tab") as Tab | null;
  const [tab, setTabState] = useState<Tab>(
    initialTab && ["candidates", "scorecard", "posting"].includes(initialTab) ? initialTab : "candidates",
  );
  /** Switch tabs and keep the URL in step, so a refresh or a shared link opens the same tab. */
  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "candidates") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  const [role, setRole] = useState<RoleDTO | null>(null);
  const [card, setCard] = useState<Scorecard | null>(null); // live copy: weight sliders change this instantly
  const [candidates, setCandidates] = useState<CandidateDTO[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [blind, setBlind] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rescreening, setRescreening] = useState<{ done: number; total: number } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rescreenBusy = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ role: RoleDTO; candidates: CandidateDTO[] }>(`/api/roles/${id}`);
      setRole(data.role);
      setCard(data.role.scorecard);
      setCandidates(data.candidates);
      rememberRole({ id: data.role._id, title: data.role.title, at: data.role.createdAt });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const ranked = useMemo(() => (card ? rankPool(candidates, card) : []), [candidates, card]);
  const stale = useMemo(
    () => candidates.filter((c) => c.status === "done" && role && c.criteriaHash !== role.criteriaHash),
    [candidates, role],
  );

  /** Weight changes: re-rank instantly, save quietly in the background. */
  function changeWeights(next: Scorecard) {
    setCard(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const { role: r } = await api<{ role: RoleDTO }>(`/api/roles/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ scorecard: next }),
        });
        setRole(r);
      } catch (e) {
        setError((e as Error).message);
      }
    }, 700);
  }

  async function saveScorecard(next: Scorecard, title?: string) {
    // A full save supersedes any pending weight-only save, so it can't overwrite this one.
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const { role: r } = await api<{ role: RoleDTO }>(`/api/roles/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ scorecard: next, title }),
    });
    setRole(r);
    setCard(r.scorecard);
    return r;
  }

  async function uploadFiles(all: File[]) {
    // Too-large files fail here with a clear message instead of a platform 413.
    const tooBig = all.filter((f) => f.size > MAX_UPLOAD_BYTES);
    if (tooBig.length) {
      setUploads((u) => [
        ...u,
        ...tooBig.map((f, i) => ({
          key: `${Date.now()}-big-${i}-${f.name}`,
          fileName: f.name,
          step: "error" as const,
          error: "File is larger than 4 MB.",
        })),
      ]);
    }
    const files = all.filter((f) => f.size <= MAX_UPLOAD_BYTES);
    if (!files.length) return;
    const items: UploadItem[] = files.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, fileName: f.name, step: "queued" }));
    setUploads((u) => [...u, ...items]);
    setTab("candidates");
    await pool(
      files.map((file, i) => ({ file, key: items[i].key })),
      4,
      async ({ file, key }) => {
        const fd = new FormData();
        fd.append("file", file);
        try {
          const cand = await streamScreening(`/api/roles/${id}/candidates`, fd, (step) =>
            setUploads((u) => u.map((x) => (x.key === key ? { ...x, step } : x))),
          );
          setCandidates((c) => [...c, cand]);
          setUploads((u) => u.filter((x) => x.key !== key));
        } catch (e) {
          setUploads((u) => u.map((x) => (x.key === key ? { ...x, step: "error", error: (e as Error).message } : x)));
        }
      },
    );
  }

  async function rescreenStale(list = stale) {
    // One re-screen at a time; anything still stale afterwards shows the banner again.
    if (rescreenBusy.current || !list.length) return;
    rescreenBusy.current = true;
    setRescreening({ done: 0, total: list.length });
    await pool(list, 4, async (c) => {
      try {
        const updated = await streamScreening(`/api/candidates/${c._id}`, null, () => {});
        setCandidates((cs) => cs.map((x) => (x._id === updated._id ? updated : x)));
      } catch (e) {
        setError((e as Error).message);
      }
      setRescreening((r) => (r ? { ...r, done: r.done + 1 } : r));
    });
    setRescreening(null);
    rescreenBusy.current = false;
  }

  async function removeCandidate(cid: string) {
    if (!window.confirm("Remove this candidate from the job? This can't be undone.")) return;
    try {
      await api(`/api/candidates/${cid}`, { method: "DELETE" });
      setCandidates((c) => c.filter((x) => x._id !== cid));
      setSelected(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (error && !role) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <p className="label text-secondary">Couldn&apos;t open this job</p>
        <div className="mt-4 text-left">
          <ErrorNote message={error} />
        </div>
        <Link href="/app" className="mt-6 inline-flex font-semibold text-signal hover:underline">
          ← Back to My jobs
        </Link>
      </div>
    );
  }
  if (!role || !card) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading the job">
        <div className="h-4 w-32 animate-pulse rounded-full bg-ink/[0.06]" />
        <div className="mt-4 h-10 w-2/3 animate-pulse rounded-xl bg-ink/[0.07]" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full bg-ink/[0.05]" />
        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/70 ring-1 ring-rule/60" style={{ animationDelay: `${i * 80}ms` }} />
            ))}
          </div>
          <div className="hidden h-80 animate-pulse rounded-2xl bg-white/70 ring-1 ring-rule/60 lg:block" />
        </div>
      </div>
    );
  }

  const selectedRanked = ranked.find((r) => r.candidate._id === selected) ?? null;
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "candidates", label: "Shortlist", count: candidates.length },
    { key: "scorecard", label: "What we look for" },
    { key: "posting", label: "Job post" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-secondary">
        <Link href="/app" className="transition hover:text-signal">
          My jobs
        </Link>
        <span aria-hidden className="text-rule">
          /
        </span>
        <span className="text-ink">{role.isDemo ? "Sample job" : "This job"}</span>
        {role.isDemo && (
          <span className="label ml-1 rounded-full bg-wash px-2 py-0.5 text-[0.62rem] text-signal ring-1 ring-signal/15">
            Fictional resumes
          </span>
        )}
      </nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="display text-[2rem] sm:text-[2.75rem]">{role.title}</h1>
          {role.summary && <p className="text-pretty mt-2 max-w-3xl text-secondary">{role.summary}</p>}
        </div>
        <div
          role="tablist"
          aria-label="Sections"
          className="lift flex w-full rounded-full border border-rule/80 bg-white p-1 sm:w-auto"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const i = tabs.findIndex((t) => t.key === tab);
            const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
            setTab(next.key);
            (e.currentTarget.querySelector(`[data-tab="${next.key}"]`) as HTMLElement | null)?.focus();
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.key}
              data-tab={t.key}
              role="tab"
              type="button"
              aria-selected={tab === t.key}
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => setTab(t.key)}
              className={cx(
                "flex-1 rounded-full px-2.5 py-2 text-[13px] font-medium leading-tight transition min-[400px]:whitespace-nowrap sm:flex-none sm:px-4 sm:text-sm",
                tab === t.key ? "bg-ink text-paper shadow-[0_4px_12px_-4px_rgba(0,0,0,.45)]" : "text-secondary hover:text-ink",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cx(
                    "ml-1.5 rounded-full px-1.5 py-px font-mono text-[10px]",
                    tab === t.key ? "bg-white/15 text-paper" : "bg-ink/5 text-secondary",
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <ErrorNote message={error} />
      </div>

      <FirstVisitTip tab={tab} hasCandidates={candidates.length > 0} />

      {tab === "scorecard" && (
        <ScorecardEditor
          role={{ ...role, scorecard: card }}
          onSave={async (next, title) => {
            const r = await saveScorecard(next, title);
            const needs = candidates.filter((c) => c.status === "done" && c.criteriaHash !== r.criteriaHash);
            if (needs.length) {
              setTab("candidates");
              rescreenStale(needs);
            }
          }}
          onGoToCandidates={() => setTab("candidates")}
        />
      )}

      {tab === "posting" && <PostingView role={role} onUpdated={(posting) => setRole((r) => r && { ...r, posting })} />}

      {tab === "candidates" && (
        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4 min-w-0">
            {stale.length > 0 && !rescreening && (
              <div className="row-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white px-4 py-3 text-sm">
                <span>
                  The scorecard changed. <b>{stale.length}</b> candidate{stale.length > 1 ? "s were" : " was"} screened against
                  the old version.
                </span>
                <Button size="sm" onClick={() => rescreenStale()}>
                  Re-screen
                </Button>
              </div>
            )}
            {rescreening && (
              <div className="row-in rounded-2xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <Spinner className="text-burgundy" /> Re-screening against the new scorecard…
                  <span className="ml-auto font-mono text-xs tabular-nums text-burgundy">
                    {rescreening.done}/{rescreening.total}
                  </span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-burgundy-100">
                  <div
                    className="h-full rounded-full bg-burgundy transition-[width] duration-500"
                    style={{ width: `${(rescreening.done / Math.max(1, rescreening.total)) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <InsightsBanner
              role={role}
              candidateCount={ranked.length}
              nameOf={(file) => {
                const i = ranked.findIndex((x) => x.candidate.fileName === file);
                return i < 0 ? undefined : displayName(ranked[i].candidate, ranked[i].rank, blind);
              }}
              onInsights={(insights) => setRole((r) => r && { ...r, insights })}
              onApply={async (next) => {
                const r = await saveScorecard(next);
                const needs = candidates.filter((c) => c.status === "done" && c.criteriaHash !== r.criteriaHash);
                if (needs.length) rescreenStale(needs);
              }}
              card={card}
            />

            <UploadPanel uploads={uploads} onFiles={uploadFiles} onDismiss={(k) => setUploads((u) => u.filter((x) => x.key !== k))} compact={candidates.length > 0} />

            <Shortlist
              ranked={ranked}
              errors={candidates.filter((c) => c.status === "error")}
              blind={blind}
              onSelect={setSelected}
              onRemove={removeCandidate}
            />
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20">
            <WeightPanel card={card} onChange={changeWeights} blind={blind} onBlind={setBlind} />
          </aside>
        </div>
      )}

      {selectedRanked && (
        <CandidateDrawer
          key={selectedRanked.candidate._id}
          ranked={selectedRanked}
          card={card}
          total={ranked.length}
          blind={blind}
          onClose={() => setSelected(null)}
          onRemove={() => removeCandidate(selectedRanked.candidate._id)}
        />
      )}
    </div>
  );
}

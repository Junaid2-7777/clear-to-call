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

export default function RoleWorkspace({ id }: { id: string }) {
  const search = useSearchParams();
  const [tab, setTab] = useState<Tab>((search.get("tab") as Tab) || "candidates");
  const [role, setRole] = useState<RoleDTO | null>(null);
  const [card, setCard] = useState<Scorecard | null>(null); // live copy: weight sliders change this instantly
  const [candidates, setCandidates] = useState<CandidateDTO[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [blind, setBlind] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rescreening, setRescreening] = useState<{ done: number; total: number } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    const { role: r } = await api<{ role: RoleDTO }>(`/api/roles/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ scorecard: next, title }),
    });
    setRole(r);
    setCard(r.scorecard);
    return r;
  }

  async function uploadFiles(files: File[]) {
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
  }

  async function removeCandidate(cid: string) {
    await api(`/api/candidates/${cid}`, { method: "DELETE" });
    setCandidates((c) => c.filter((x) => x._id !== cid));
    setSelected(null);
  }

  if (error && !role) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <ErrorNote message={error} />
      </div>
    );
  }
  if (!role || !card) {
    return (
      <div className="grid place-items-center py-32 text-secondary">
        <Spinner />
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <nav aria-label="Breadcrumb" className="text-sm text-secondary">
        <Link href="/app" className="hover:text-signal hover:underline">
          My jobs
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <span className="text-ink">{role.isDemo ? "Sample job" : "This job"}</span>
      </nav>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display text-3xl sm:text-4xl">{role.title}</h1>
          {role.summary && <p className="mt-1.5 max-w-3xl text-secondary">{role.summary}</p>}
        </div>
        <div role="tablist" aria-label="Sections" className="flex w-full rounded-full border border-rule bg-white p-1 sm:w-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cx(
                "flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition sm:flex-none sm:px-4",
                tab === t.key ? "bg-ink text-paper" : "text-secondary hover:text-ink",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={cx("ml-1.5 text-xs", tab === t.key ? "text-fog" : "text-secondary/70")}>{t.count}</span>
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
          role={role}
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

      {tab === "posting" && <PostingView role={role} onUpdated={(posting) => setRole({ ...role, posting })} />}

      {tab === "candidates" && (
        <div className="mt-4 grid lg:grid-cols-[1fr_300px] gap-6 items-start">
          <div className="space-y-4 min-w-0">
            {stale.length > 0 && !rescreening && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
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
              <div className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
                <Spinner className="text-sky-600" /> Re-screening against the new scorecard… {rescreening.done}/{rescreening.total}
              </div>
            )}

            <InsightsBanner
              role={role}
              candidateCount={ranked.length}
              nameOf={(file) => {
                const i = ranked.findIndex((x) => x.candidate.fileName === file);
                return i < 0 ? undefined : displayName(ranked[i].candidate, ranked[i].rank, blind);
              }}
              onInsights={(insights) => setRole({ ...role, insights })}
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

          <aside className="lg:sticky lg:top-20 space-y-4">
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

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Gem, Shield, Alert } from "@/components/icons";
import { cx } from "@/lib/cx";

/**
 * The hero card: 20 resumes arrive one by one and the shortlist re-sorts itself as each is scored.
 * Names, titles, scores, groups and badges are the real results of the demo job (fictional resumes).
 * Loops; with reduced motion it shows the finished list.
 */

type Tier = "clear" | "conditional" | "refer" | "declined";
type Row = { name: string; title: string; tier: Tier; score: number; badge?: "gem" | "buzz" | "shield" };

// Arrival order (not rank order), so the list visibly reshuffles as stronger people land.
const ARRIVALS: Row[] = [
  { name: "Brandon Carter", title: "Loan Officer", tier: "refer", score: 39, badge: "buzz" },
  { name: "Rachel Thompson", title: "Loan Officer", tier: "clear", score: 84 },
  { name: "Tyler Nguyen", title: "Loan Officer", tier: "declined", score: 84 },
  { name: "Dolores Washington", title: "Home Loan Advisor", tier: "conditional", score: 68, badge: "gem" },
  { name: "Gregory Stevens", title: "Loan Officer", tier: "refer", score: 72, badge: "shield" },
  { name: "Marcus Johnson", title: "Loan Officer", tier: "clear", score: 93 },
  { name: "Angela Rivera", title: "Loan Officer", tier: "conditional", score: 84 },
  { name: "Priya Patel", title: "Loan Officer", tier: "clear", score: 94, badge: "gem" },
  { name: "Lauren Whitfield", title: "Loan Officer", tier: "declined", score: 31 },
  { name: "Richard Alvarez", title: "Branch Manager", tier: "clear", score: 92, badge: "gem" },
  { name: "Nina Petrov", title: "Loan Officer", tier: "refer", score: 61 },
  { name: "Maria Gonzalez", title: "Senior Loan Officer", tier: "clear", score: 100 },
  { name: "Sofia Hernandez", title: "Loan Officer", tier: "declined", score: 89 },
  { name: "Patricia Dunn", title: "Senior Loan Officer", tier: "clear", score: 91 },
  { name: "Kevin O'Brien", title: "Home Loan Consultant", tier: "refer", score: 51 },
  { name: "Hannah Brooks", title: "Real Estate Agent", tier: "declined", score: 34 },
  { name: "Daniel Kim", title: "Loan Officer", tier: "refer", score: 18 },
  { name: "Aaliyah Brooks", title: "Loan Officer", tier: "declined", score: 48 },
  { name: "Omar Farouk", title: "Personal Banker", tier: "declined", score: 15 },
  { name: "Emily Zhang", title: "Finance Tutor", tier: "declined", score: 9 },
];

const ORDER: Tier[] = ["clear", "conditional", "refer", "declined"];
const TIER: Record<Tier, { label: string; stroke: string; chip: string; dot: string }> = {
  clear: { label: "Clear to Call", stroke: "#6D001A", chip: "bg-burgundy text-white", dot: "bg-burgundy" },
  conditional: { label: "Conditional", stroke: "#B8566E", chip: "bg-burgundy-100 text-burgundy", dot: "bg-[#B8566E]" },
  refer: { label: "Refer", stroke: "#8F8A86", chip: "bg-black/[0.06] text-black/70", dot: "bg-[#8F8A86]" },
  declined: { label: "Declined", stroke: "#CFCAC6", chip: "bg-black/[0.03] text-black/60", dot: "bg-[#CFCAC6]" },
};

const TICK = 760;
const VISIBLE = 6;
const ROW_H = 60;

function Ring({ score, tier }: { score: number; tier: Tier }) {
  const r = 14;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r={r} stroke="rgb(0 0 0 / .07)" strokeWidth="3" fill="none" />
        <circle
          cx="18"
          cy="18"
          r={r}
          stroke={TIER[tier].stroke}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <span className="font-mono text-[11px] font-medium tabular-nums text-black">{score}</span>
    </span>
  );
}

function BadgeIcon({ kind }: { kind: NonNullable<Row["badge"]> }) {
  const map = {
    gem: { Icon: Gem, label: "Hidden gem", cls: "text-burgundy" },
    buzz: { Icon: Alert, label: "Buzzwords, little proof", cls: "text-amber-700" },
    shield: { Icon: Shield, label: "Hidden text caught", cls: "text-black/70" },
  }[kind];
  return (
    <span title={map.label} className={cx("inline-flex", map.cls)}>
      <map.Icon size={13} />
      <span className="sr-only">{map.label}</span>
    </span>
  );
}

export default function LiveShortlist() {
  // step = resumes finished. Runs past 20 to hold the final list for a few ticks.
  const [step, setStep] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => setStep(ARRIVALS.length), 0);
      return () => window.clearTimeout(t);
    }
    // Only tick while the card is on screen (and the tab is visible), so it costs nothing off screen.
    let s = 0;
    let id: number | undefined;
    const start = () => {
      if (id !== undefined || document.hidden) return;
      id = window.setInterval(() => {
        s = (s + 1) % (ARRIVALS.length + 8);
        setStep(Math.min(s, ARRIVALS.length));
      }, TICK);
    };
    const stop = () => {
      if (id !== undefined) window.clearInterval(id);
      id = undefined;
    };
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    if (root.current) io.observe(root.current);
    const onVis = () => (document.hidden || !visible ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const done = ARRIVALS.slice(0, step);
  const ranked = useMemo(
    () => [...done].sort((a, b) => ORDER.indexOf(a.tier) - ORDER.indexOf(b.tier) || b.score - a.score),
    [done],
  );
  const position = new Map(ranked.map((r, i) => [r.name, i]));
  const counts = ORDER.map((t) => done.filter((d) => d.tier === t).length);
  const finished = step >= ARRIVALS.length;
  const latest = finished ? null : ARRIVALS[step - 1];

  return (
    <div ref={root} aria-hidden="true" className="overflow-hidden rounded-[24px] bg-white text-black shadow-[0_40px_100px_-30px_rgba(0,0,0,.75)]">
      <div className="flex items-start justify-between gap-4 border-b border-black/[0.07] px-5 pb-4 pt-5 sm:px-6">
        <div className="min-w-0">
          <p className="label text-[0.62rem] text-black/60">Shortlist</p>
          <p className="mt-1 text-[15px] font-semibold leading-snug">Mortgage Loan Officer, Dallas</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-xs tabular-nums text-black/60">
            {done.length}/20 screened
          </p>
          <div className="mt-2 h-1 w-28 overflow-hidden rounded-full bg-black/[0.07]">
            <div className="h-full rounded-full bg-burgundy transition-[width] duration-700" style={{ width: `${(done.length / 20) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-b border-black/[0.07] sm:grid-cols-4">
        {ORDER.map((t, i) => (
          <div key={t} className={cx("flex flex-col border-black/[0.07] px-3 py-3 sm:px-4", i % 2 === 1 && "border-l", i >= 2 && "border-t sm:border-t-0", i === 2 && "sm:border-l")}>
            <span className="flex items-start gap-1.5">
              <span className={cx("mt-[4px] h-1.5 w-1.5 shrink-0 rounded-full", TIER[t].dot)} />
              <span className="text-[10px] leading-tight text-black/55 sm:whitespace-nowrap sm:text-[11px]">{TIER[t].label}</span>
            </span>
            <span className={cx("mt-auto block pt-1 font-mono text-lg tabular-nums", counts[i] ? "text-black" : "text-black/25")}>{counts[i]}</span>
          </div>
        ))}
      </div>

      <div className="relative mx-2 my-2 overflow-hidden sm:mx-3" style={{ height: VISIBLE * ROW_H }}>
        {done.length === 0 && (
          <div className="absolute inset-0 grid place-items-center text-sm text-black/50">Reading resumes…</div>
        )}
        {done.map((r) => {
          const pos = position.get(r.name)!;
          return (
            <div
              key={r.name}
              className={cx(
                "absolute inset-x-0 top-0 flex items-center gap-3 rounded-2xl px-3 transition-[transform,opacity,background-color] duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
                r === latest ? "z-10 bg-burgundy-50" : "bg-white",
                pos >= VISIBLE ? "opacity-0" : "opacity-100",
              )}
              style={{ transform: `translateY(${Math.min(pos, VISIBLE) * ROW_H}px)`, height: ROW_H }}
            >
              <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-black/55">{pos + 1}</span>
              <Ring score={r.score} tier={r.tier} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="whitespace-nowrap text-sm font-medium">{r.name}</span>
                  {r.badge && <BadgeIcon kind={r.badge} />}
                </span>
                <span className="block whitespace-nowrap text-xs text-black/60">{r.title}</span>
              </span>
              <span className={cx("hidden shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex", TIER[r.tier].chip)}>
                {TIER[r.tier].label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

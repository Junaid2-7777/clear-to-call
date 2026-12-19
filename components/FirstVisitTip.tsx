"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Cross } from "@/components/icons";

const KEY = "ctc.tipDismissed";
const subscribe = () => () => {};

/** A short "how to read this page" note, shown until the visitor closes it once. */
export default function FirstVisitTip({ tab, hasCandidates }: { tab: string; hasCandidates: boolean }) {
  const stored = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "1", () => true);
  const [closed, setClosed] = useState(false);
  if (stored || closed || tab !== "candidates" || !hasCandidates) return null;

  const close = () => {
    localStorage.setItem(KEY, "1");
    setClosed(true);
  };

  return (
    <aside
      aria-label="How to read this page"
      className="on-dark row-in relative isolate mt-5 overflow-hidden rounded-[22px] bg-black px-5 py-5 pr-12 text-white sm:px-6"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close tip"
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-fog hover:bg-white/10 hover:text-white"
      >
        <Cross size={15} />
      </button>
      <p className="label text-white/55">How to read this page</p>
      <ol className="mt-3 grid gap-4 text-sm sm:grid-cols-3">
        <li>
          <span className="mb-1.5 grid h-6 w-6 place-items-center rounded-full bg-burgundy font-mono text-[11px] text-white">1</span>
          <b className="text-white">Start at the top.</b>{" "}
          <span className="text-fog">Everyone is sorted into four groups. “Clear to Call” means phone them first.</span>
        </li>
        <li>
          <span className="mb-1.5 grid h-6 w-6 place-items-center rounded-full bg-burgundy font-mono text-[11px] text-white">2</span>
          <b className="text-white">Click a person.</b>{" "}
          <span className="text-fog">See the exact resume lines behind each score, and the questions to ask.</span>
        </li>
        <li>
          <span className="mb-1.5 grid h-6 w-6 place-items-center rounded-full bg-burgundy font-mono text-[11px] text-white">3</span>
          <b className="text-white">Change what matters.</b>{" "}
          <span className="text-fog">Drag the “What matters most” sliders and the list re-sorts instantly.</span>
        </li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <button type="button" onClick={close} className="font-semibold text-white hover:underline">
          Got it
        </button>
        <Link href="/guide" className="text-fog underline-offset-4 hover:text-white hover:underline">
          Read the 2-minute guide
        </Link>
      </div>
    </aside>
  );
}

"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";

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
      className="on-dark relative mt-4 rounded-2xl bg-night px-5 py-5 pr-12 text-paper sm:px-6"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close tip"
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-fog hover:bg-white/10 hover:text-paper"
      >
        ✕
      </button>
      <p className="label text-mint">How to read this page</p>
      <ol className="mt-3 grid gap-4 text-sm sm:grid-cols-3">
        <li>
          <b className="text-paper">1. Start at the top.</b>{" "}
          <span className="text-fog">Everyone is sorted into four groups. “Clear to Call” means phone them first.</span>
        </li>
        <li>
          <b className="text-paper">2. Click a person.</b>{" "}
          <span className="text-fog">See the exact resume lines behind each score, and the questions to ask.</span>
        </li>
        <li>
          <b className="text-paper">3. Change what matters.</b>{" "}
          <span className="text-fog">Drag the “What matters most” sliders and the list re-sorts instantly.</span>
        </li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <button type="button" onClick={close} className="font-semibold text-mint hover:underline">
          Got it
        </button>
        <Link href="/guide" className="text-fog underline-offset-4 hover:text-paper hover:underline">
          Read the 2-minute guide
        </Link>
      </div>
    </aside>
  );
}

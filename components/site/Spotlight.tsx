"use client";

import { useRef } from "react";

/**
 * Tracks the pointer over a group of `.spot` cards and sets --mx / --my on each, so every card's
 * radial glow follows the cursor (see .spot in globals.css). One listener for the whole group.
 */
export default function Spotlight({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={(e) => {
        const cards = ref.current?.querySelectorAll<HTMLElement>(".spot");
        cards?.forEach((card) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      }}
    >
      {children}
    </div>
  );
}

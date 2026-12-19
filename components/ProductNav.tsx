"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

const LINKS = [
  { href: "/app", label: "My jobs", match: (p: string) => p.startsWith("/app") },
  { href: "/guide", label: "How to use", match: (p: string) => p.startsWith("/guide") },
];

export default function ProductNav() {
  const path = usePathname();
  return (
    <nav aria-label="App" className="flex items-center gap-1 rounded-full bg-white/[0.04] p-1 text-sm ring-1 ring-white/[0.06]">
      {LINKS.map((l) => {
        const active = l.match(path);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "rounded-full px-3.5 py-1.5 transition",
              active ? "bg-white/[0.1] text-paper shadow-[inset_0_1px_0_rgba(255,255,255,.08)]" : "text-fog hover:text-paper",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

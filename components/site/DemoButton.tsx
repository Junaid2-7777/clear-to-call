"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, rememberRole } from "@/lib/client";
import { cx } from "@/lib/cx";

/**
 * Opens the demo: copies the pre-screened Mortgage Loan Officer role (20 fictional resumes) for this
 * visitor and goes straight to the shortlist. Used on the landing page, /app and the guide.
 */
export default function DemoButton({
  children = "Try it with sample resumes",
  variant = "mint",
  className,
}: {
  children?: React.ReactNode;
  variant?: "mint" | "signal" | "outline";
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/demo", { method: "POST", body: JSON.stringify({}) });
      rememberRole({ id, title: "Mortgage Loan Officer (demo)", at: new Date().toISOString() });
      router.push(`/app/roles/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className={cx(
          "group inline-flex h-14 items-center gap-3 rounded-full px-7 text-base font-semibold transition disabled:cursor-wait",
          variant === "mint" && "bg-mint text-ink hover:bg-[#a6f5c9]",
          variant === "signal" && "bg-signal text-paper hover:bg-signal-dark",
          variant === "outline" && "border border-current/25 hover:border-current/60",
          className,
        )}
      >
        {busy ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            Opening the demo…
          </>
        ) : (
          <>
            {children}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
          </>
        )}
      </button>
      {error && (
        <span role="alert" className="text-sm text-rose-300">
          {error}
        </span>
      )}
    </span>
  );
}

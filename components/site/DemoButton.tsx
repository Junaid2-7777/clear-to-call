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
  size = "lg",
  className,
}: {
  children?: React.ReactNode;
  variant?: "mint" | "signal" | "outline";
  size?: "md" | "lg";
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
        aria-busy={busy}
        className={cx(
          "group inline-flex items-center gap-3 rounded-full font-semibold transition-[transform,box-shadow,background-color] duration-300 active:scale-[0.98] disabled:cursor-wait",
          size === "lg" ? "h-14 px-7 text-base" : "h-11 px-5 text-sm",
          variant === "mint" && "btn-mint",
          variant === "signal" &&
            "bg-signal text-paper shadow-[0_10px_30px_-12px_rgba(16,115,79,.7),inset_0_1px_0_rgba(255,255,255,.15)] hover:bg-signal-dark",
          variant === "outline" && "border border-current/25 hover:border-current/60",
          className,
        )}
      >
        {busy ? (
          <>
            <span className="relative h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            <span className="relative">Opening the demo…</span>
          </>
        ) : (
          <>
            <span className="relative">{children}</span>
            <span
              aria-hidden
              className={cx(
                "relative grid h-7 w-7 place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5",
                variant === "mint" ? "bg-ink text-mint" : "bg-white/15",
                size === "md" && "h-6 w-6",
              )}
            >
              →
            </span>
          </>
        )}
      </button>
      {error && (
        <span role="alert" className={cx("text-sm", variant === "mint" ? "text-rose-300" : "text-rose-700")}>
          {error}
        </span>
      )}
    </span>
  );
}

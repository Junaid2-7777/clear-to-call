"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "@/components/icons";
import { api, rememberRole } from "@/lib/client";
import { cx } from "@/lib/cx";

/**
 * Opens the demo: copies the pre-screened Mortgage Loan Officer role (20 fictional resumes) for this
 * visitor and goes straight to the shortlist. Used on the landing page, /app and the guide.
 */
export default function DemoButton({
  children = "Try it with sample resumes",
  variant = "primary",
  size = "lg",
  className,
}: {
  children?: React.ReactNode;
  /** primary: burgundy. light: white button for burgundy or silk backgrounds. */
  variant?: "primary" | "light";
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
          "group inline-flex items-center rounded-full font-semibold transition active:scale-[0.98] disabled:cursor-wait",
          size === "lg" ? "h-14 gap-4 pl-7 pr-2 text-base" : "h-11 gap-3 pl-5 pr-1.5 text-sm",
          variant === "primary" ? "btn-primary" : "bg-white text-black hover:bg-white/90",
          className,
        )}
      >
        <span>{busy ? "Opening the demo…" : children}</span>
        <span
          aria-hidden
          className={cx(
            "grid place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5",
            size === "lg" ? "h-10 w-10" : "h-8 w-8",
            variant === "primary" ? "bg-white text-burgundy" : "bg-burgundy text-white",
          )}
        >
          {busy ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          ) : (
            <ArrowRight size={size === "lg" ? 18 : 15} />
          )}
        </span>
      </button>
      {error && (
        <span role="alert" className="text-sm text-rose-300">
          {error}
        </span>
      )}
    </span>
  );
}

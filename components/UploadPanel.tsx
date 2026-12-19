"use client";

import { useRef, useState } from "react";
import { cx, Spinner } from "./ui";
import { Cross } from "@/components/icons";

export type UploadItem = { key: string; fileName: string; step: string; error?: string };

const STEP_LABEL: Record<string, string> = {
  queued: "Queued",
  parsing: "Reading file",
  scanning: "Checking for hidden instructions",
  extracting: "Extracting profile",
  redacting: "Anonymising",
  scoring: "Scoring against scorecard",
  verifying: "Verifying evidence",
  saving: "Saving",
  error: "Failed",
};
const ORDER = ["queued", "parsing", "scanning", "extracting", "redacting", "scoring", "verifying", "saving"];

export default function UploadPanel({
  uploads,
  onFiles,
  onDismiss,
  compact,
}: {
  uploads: UploadItem[];
  onFiles: (files: File[]) => void;
  onDismiss: (key: string) => void;
  compact: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const accept = (list: FileList | null) => {
    if (!list) return;
    const all = [...list];
    const ok = all.filter((f) => /\.(pdf|docx|txt)$/i.test(f.name));
    const files = ok.slice(0, 30);
    const skipped = all.length - ok.length;
    const extra = ok.length - files.length;
    // Tell the user about files we didn't take, instead of dropping them silently.
    const parts: string[] = [];
    if (skipped) parts.push(`${skipped} file${skipped === 1 ? " isn't" : "s aren't"} PDF, Word (.docx) or text, so ${skipped === 1 ? "it was" : "they were"} skipped`);
    if (extra) parts.push(`only the first 30 were added (${extra} left out); add the rest after`);
    setNotice(parts.length ? parts.join(". ") + "." : null);
    if (files.length) onFiles(files);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          accept(e.dataTransfer.files);
        }}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Add resumes: drop files here or press Enter to choose"
        className={cx(
          "group relative cursor-pointer overflow-hidden rounded-[20px] border-2 border-dashed text-center transition duration-300",
          compact ? "px-4 py-3.5" : "px-6 py-12",
          over ? "scale-[1.01] border-signal bg-wash" : "border-rule bg-white/70 hover:border-signal/50 hover:bg-white",
        )}
      >
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          className="hidden"
          onChange={(e) => {
            accept(e.target.files);
            e.target.value = "";
          }}
        />
        {compact ? (
          <p className="flex items-center justify-center gap-2 text-sm text-secondary">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-wash font-semibold text-signal transition group-hover:bg-signal group-hover:text-paper">
              +
            </span>
            <span className="font-medium text-signal">Add resumes</span>
            <span className="hidden sm:inline">· drop PDF, DOCX or TXT here</span>
          </p>
        ) : (
          <>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-wash text-2xl text-signal transition duration-300 group-hover:-translate-y-1 group-hover:bg-signal group-hover:text-paper">
              ⇡
            </div>
            <p className="mt-4 text-lg font-semibold">{over ? "Let go to add them" : "Drop resumes here, or click to choose"}</p>
            <p className="mt-1 text-sm text-secondary">PDF, DOCX or TXT · up to 30 at a time · names are hidden from the scorer</p>
          </>
        )}
      </div>

      {notice && (
        <p role="status" className="flex items-start justify-between gap-3 rounded-xl bg-amber-50 px-3.5 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-amber-900/60 hover:text-amber-900">
            <Cross size={14} />
          </button>
        </p>
      )}

      {uploads.length > 0 && (
        <ul className="lift divide-y divide-rule/70 overflow-hidden rounded-[18px] border border-rule/80 bg-white">
          {uploads.map((u) => {
            const progress = u.step === "error" ? 1 : (ORDER.indexOf(u.step) + 1) / (ORDER.length + 1);
            return (
              <li key={u.key} className="row-in px-4 py-3">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 break-all font-medium">{u.fileName}</span>
                  <span className={cx("flex items-center gap-2 shrink-0 text-xs", u.step === "error" ? "text-rose-600" : "text-secondary")}>
                    {u.step !== "error" && u.step !== "queued" && <Spinner className="h-3 w-3" />}
                    {STEP_LABEL[u.step] ?? u.step}
                    {u.step === "error" && (
                      <button type="button" onClick={() => onDismiss(u.key)} aria-label={`Dismiss ${u.fileName}`} className="text-secondary/70 hover:text-secondary">
                        <Cross size={14} />
                      </button>
                    )}
                  </span>
                </div>
                {u.error ? (
                  <p className="mt-1 text-xs text-rose-600">{u.error}</p>
                ) : (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/5">
                    <div className="h-full rounded-full bg-gradient-to-r from-burgundy to-burgundy-bright transition-all duration-500" style={{ width: `${progress * 100}%` }} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

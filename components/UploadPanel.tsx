"use client";

import { useRef, useState } from "react";
import { cx, Spinner } from "./ui";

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

  const accept = (list: FileList | null) => {
    if (!list) return;
    const files = [...list].filter((f) => /\.(pdf|docx|txt)$/i.test(f.name)).slice(0, 30);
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
        className={cx(
          "cursor-pointer rounded-xl border-2 border-dashed text-center transition",
          compact ? "px-4 py-3" : "px-6 py-10",
          over ? "border-brand bg-brand-soft" : "border-slate-300 bg-white hover:border-brand/60",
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
          <p className="text-sm text-slate-600">
            <span className="font-medium text-brand">+ Add resumes</span> · drop PDF / DOCX here
          </p>
        ) : (
          <>
            <p className="font-medium">Drop resumes here, or click to choose</p>
            <p className="mt-1 text-sm text-slate-500">PDF, DOCX or TXT · up to 30 at a time · names are hidden from the scorer</p>
          </>
        )}
      </div>

      {uploads.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {uploads.map((u) => {
            const progress = u.step === "error" ? 1 : (ORDER.indexOf(u.step) + 1) / (ORDER.length + 1);
            return (
              <li key={u.key} className="px-4 py-2.5 row-in">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{u.fileName}</span>
                  <span className={cx("flex items-center gap-2 shrink-0 text-xs", u.step === "error" ? "text-rose-600" : "text-slate-500")}>
                    {u.step !== "error" && u.step !== "queued" && <Spinner className="h-3 w-3" />}
                    {STEP_LABEL[u.step] ?? u.step}
                    {u.step === "error" && (
                      <button onClick={() => onDismiss(u.key)} className="text-slate-400 hover:text-slate-600">
                        ✕
                      </button>
                    )}
                  </span>
                </div>
                {u.error ? (
                  <p className="mt-1 text-xs text-rose-600">{u.error}</p>
                ) : (
                  <div className="mt-1.5 h-1 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-brand transition-all duration-500" style={{ width: `${progress * 100}%` }} />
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

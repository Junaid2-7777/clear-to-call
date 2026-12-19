"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { Button, CopyButton, ErrorNote } from "./ui";

type Email = { subject: string; body: string };

export default function OutreachBox({ candidateId, suggested }: { candidateId: string; suggested: "invite" | "decline" }) {
  const [email, setEmail] = useState<(Email & { to: string | null }) | null>(null);
  const [busy, setBusy] = useState<"invite" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sender, setSender] = useState("");

  async function draft(kind: "invite" | "decline") {
    setBusy(kind);
    setError(null);
    try {
      const r = await api<{ email: Email; to: string | null }>(`/api/candidates/${candidateId}/outreach`, {
        method: "POST",
        body: JSON.stringify({ kind }),
      });
      setEmail({ ...r.email, to: r.to });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const body = email ? email.body.replaceAll("{{sender}}", sender.trim() || "[Your name]") : "";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium mr-auto">Draft an email</span>
        <Button size="sm" variant={suggested === "invite" ? "primary" : "secondary"} loading={busy === "invite"} onClick={() => draft("invite")}>
          Invite to phone screen
        </Button>
        <Button size="sm" variant={suggested === "decline" ? "primary" : "secondary"} loading={busy === "decline"} onClick={() => draft("decline")}>
          Polite decline
        </Button>
      </div>
      <ErrorNote message={error} />
      {email && (
        <div className="mt-3 space-y-2">
          <input
            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-brand"
            placeholder="Your name (sign-off)"
            value={sender}
            onChange={(e) => setSender(e.target.value)}
          />
          <p className="text-sm">
            <b>Subject:</b> {email.subject}
          </p>
          <pre className="whitespace-pre-wrap rounded-md bg-slate-50 p-3 font-sans text-sm">{body}</pre>
          <div className="flex justify-end gap-2">
            {email.to && (
              <a
                className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50"
                href={`mailto:${email.to}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(body)}`}
              >
                Open in email app
              </a>
            )}
            <CopyButton text={`Subject: ${email.subject}\n\n${body}`} />
          </div>
        </div>
      )}
    </div>
  );
}

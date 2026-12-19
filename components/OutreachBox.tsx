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
    <div className="rounded-2xl border border-rule/80 bg-gradient-to-br from-white to-paper/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto">
          <span className="block text-sm font-semibold">Draft an email</span>
          <span className="block text-xs text-secondary">Written from this candidate&apos;s screening. Edit before sending.</span>
        </span>
        <Button size="sm" variant={suggested === "invite" ? "primary" : "secondary"} loading={busy === "invite"} onClick={() => draft("invite")}>
          Invite to phone screen
        </Button>
        <Button size="sm" variant={suggested === "decline" ? "primary" : "secondary"} loading={busy === "decline"} onClick={() => draft("decline")}>
          Polite decline
        </Button>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
      {email && (
        <div className="row-in mt-4 space-y-2.5">
          <input
            className="w-full rounded-xl border border-rule bg-white px-3 py-2 text-sm outline-none transition focus:border-signal focus:shadow-[0_0_0_3px_rgba(109,0,26,.1)]"
            placeholder="Your name (sign-off)"
            aria-label="Your name for the sign-off"
            value={sender}
            onChange={(e) => setSender(e.target.value)}
          />
          <p className="text-sm">
            <b>Subject:</b> {email.subject}
          </p>
          <pre className="whitespace-pre-wrap rounded-xl bg-white p-4 font-sans text-sm leading-relaxed ring-1 ring-rule/80">{body}</pre>
          <div className="flex justify-end gap-2">
            {email.to && (
              <a
                className="inline-flex h-9 items-center rounded-full border border-rule bg-white px-4 text-sm font-medium transition hover:border-signal/40 hover:text-signal"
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

"use client";

import type { CandidateDTO } from "./types";

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

/** Read a newline-delimited JSON stream, calling onLine for each object. */
export async function readNdjson(res: Response, onLine: (obj: any) => void) {
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) onLine(JSON.parse(line));
    }
  }
  if (buf.trim()) onLine(JSON.parse(buf));
}

/** Stream one screening request; resolves with the saved candidate. */
export async function streamScreening(
  url: string,
  body: BodyInit | null,
  onStep: (step: string) => void,
): Promise<CandidateDTO> {
  const res = await fetch(url, { method: "POST", body });
  let result: CandidateDTO | null = null;
  let error: string | null = null;
  await readNdjson(res, (obj) => {
    if (obj.step) onStep(obj.step);
    if (obj.error) error = obj.error;
    if (obj.done) result = obj.candidate;
  });
  if (!result) throw new Error(error || "Screening failed.");
  return result;
}

/** Run async jobs with a concurrency limit. */
export async function pool<T>(items: T[], limit: number, run: (item: T) => Promise<void>) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await run(queue.shift()!);
  });
  await Promise.all(workers);
}

const ROLES_KEY = "ctc.myRoles";
export type SavedRole = { id: string; title: string; at: string };

export function rememberRole(r: SavedRole) {
  try {
    const list: SavedRole[] = JSON.parse(localStorage.getItem(ROLES_KEY) || "[]");
    const next = [r, ...list.filter((x) => x.id !== r.id)].slice(0, 8);
    localStorage.setItem(ROLES_KEY, JSON.stringify(next));
  } catch {}
}
export function myRoles(): SavedRole[] {
  try {
    return JSON.parse(localStorage.getItem(ROLES_KEY) || "[]");
  } catch {
    return [];
  }
}

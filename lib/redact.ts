/**
 * Blind scoring: remove identity details before the resume is scored.
 * Uses what the extraction step found (name, email, phone, address, links) plus regex
 * catch-alls, so a missed extraction doesn't leak contact details.
 */

type Identity = {
  name: string | null;
  email: string | null;
  phone: string | null;
  streetAddress: string | null;
  links: string[];
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s)]+|\b(?:linkedin\.com|github\.com)\/[^\s)]+/gi;
const PHONE_RE = /(?:\+?\d[\d\s().-]{8,}\d)/g;

function replaceAllCI(text: string, value: string, token: string) {
  if (!value || value.trim().length < 3) return text;
  return text.replace(new RegExp(escape(value.trim()), "gi"), token);
}

export function redact(text: string, id: Identity): string {
  let out = text;

  // Specific values first (longest first so "Maria Lopez" goes before "Maria").
  out = replaceAllCI(out, id.email ?? "", "[EMAIL]");
  out = replaceAllCI(out, id.phone ?? "", "[PHONE]");
  out = replaceAllCI(out, id.streetAddress ?? "", "[ADDRESS]");
  for (const link of [...id.links].sort((a, b) => b.length - a.length)) out = replaceAllCI(out, link, "[LINK]");

  if (id.name) {
    out = replaceAllCI(out, id.name, "[CANDIDATE]");
    // Individual name parts (first/last), whole words only, skipping initials.
    for (const part of id.name.split(/\s+/).filter((p) => p.replace(/\W/g, "").length >= 3)) {
      // Unicode-aware word edges, so "José" or "Zoë" are caught too (\b only knows ASCII).
      out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escape(part)}(?![\\p{L}\\p{N}])`, "giu"), "[CANDIDATE]");
    }
    out = out.replace(/\[CANDIDATE\](\s+\[CANDIDATE\])+/g, "[CANDIDATE]");
  }

  // Catch-alls.
  out = out.replace(EMAIL_RE, "[EMAIL]");
  out = out.replace(URL_RE, "[LINK]");
  out = out.replace(PHONE_RE, (m) => {
    const digits = m.replace(/\D/g, "");
    // "2018 – 2020" or "2018 2019 2020" are years, not a phone number.
    const looksLikeYears = /^\s*(?:(?:19|20)\d{2}\b[\s\-–,/]*){2,}$/.test(m);
    return digits.length >= 10 && digits.length <= 15 && !looksLikeYears ? "[PHONE]" : m;
  });
  return out;
}

// Prompt: a short, personal email to a candidate. Invite to a phone screen, or a respectful decline.

export const OUTREACH_SYSTEM = `You write short, warm, professional recruiting emails.
- invite: invite the candidate to a 15-minute phone screen. Mention ONE or TWO specific things from their
  background that stood out (use the strengths given). Ask for availability. Under 120 words.
- decline: thank them, be kind and brief, no false hope, no detailed reasons, invite them to apply again
  in future. Under 90 words.
Use the candidate's first name if given, otherwise "Hi there". Sign off as "{{sender}}". No placeholders
other than {{sender}}. Never mention scores, tiers, AI, or screening software.`;

export function outreachUser(kind: "invite" | "decline", roleTitle: string, firstName: string | null, strengths: string[], summary: string) {
  return JSON.stringify({ kind, roleTitle, firstName, strengths, summary });
}

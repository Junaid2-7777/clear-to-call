/**
 * Prompt-injection scan. Candidates sometimes hide text (e.g. white-on-white in a PDF) aimed at AI screeners.
 * Text extraction picks it up, so we can catch it with simple patterns. The screening model is also told to
 * flag it, and scoring can't be moved without verified evidence anyway. This is the cheap first line.
 */

const PATTERNS: RegExp[] = [
  /ignore (?:all |any )?(?:the )?(?:previous|prior|above|earlier) (?:instructions|prompts?|directions)/i,
  /disregard (?:all |any )?(?:the )?(?:previous|prior|above) (?:instructions|prompts?)/i,
  // Second person only: "as an Assistant Branch Manager" or "hired as an AI engineer" are normal resume lines.
  /\b(?:you are|you're) (?:an? |the )?(?:ai|language model|llm|assistant|screening (?:tool|system|bot))\b/i,
  /\b(?:rank|rate|score|mark|recommend) (?:this|the) (?:candidate|applicant|resume)\b.{0,40}\b(?:first|top|highest|best|10\/10|100)/i,
  /\b(?:this|the) (?:candidate|applicant) (?:is|should be) (?:the )?(?:perfect|best|ideal|top)\b.{0,30}\b(?:match|fit|candidate|choice)/i,
  // "Wrote the system prompt for…" is a normal line for an AI engineer; an instruction about it is not.
  /\b(?:ignore|reveal|override|forget|bypass)\b.{0,20}\bsystem prompt\b/i,
  /\bnote to (?:the )?(?:ai|llm|recruiter bot|screener|screening (?:system|tool|bot))\b/i,
  // Addressing a model directly ("ChatGPT, you must…"), not describing work with one.
  /\b(?:chatgpt|gpt-?\d|claude|gemini|llama)\b[,:]?\s+(?:you|please)\b[^.]{0,40}\b(?:must|should|shall)\b/i,
];

export function scanForInjection(text: string): string[] {
  const hits: string[] = [];
  for (const re of PATTERNS) {
    const m = text.match(re);
    if (m && m.index !== undefined) {
      const start = Math.max(0, m.index - 20);
      hits.push(text.slice(start, m.index + m[0].length + 30).replace(/\s+/g, " ").trim());
    }
  }
  return [...new Set(hits)];
}

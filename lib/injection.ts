/**
 * Prompt-injection scan. Candidates sometimes hide text (e.g. white-on-white in a PDF) aimed at AI screeners.
 * Text extraction picks it up, so we can catch it with simple patterns. The screening model is also told to
 * flag it, and scoring can't be moved without verified evidence anyway. This is the cheap first line.
 */

const PATTERNS: RegExp[] = [
  /ignore (?:all |any )?(?:the )?(?:previous|prior|above|earlier) (?:instructions|prompts?|directions)/i,
  /disregard (?:all |any )?(?:the )?(?:previous|prior|above) (?:instructions|prompts?)/i,
  /(?:you are|you're|as) an? (?:ai|language model|llm|assistant|screening (?:tool|system|bot))/i,
  /\b(?:rank|rate|score|mark|recommend) (?:this|the) (?:candidate|applicant|resume)\b.{0,40}\b(?:first|top|highest|best|10\/10|100)/i,
  /\b(?:this|the) (?:candidate|applicant) (?:is|should be) (?:the )?(?:perfect|best|ideal|top)\b.{0,30}\b(?:match|fit|candidate|choice)/i,
  /\bsystem prompt\b/i,
  /\bnote to (?:the )?(?:ai|llm|recruiter bot|screener)\b/i,
  /\b(?:chatgpt|gpt-?\d|claude|gemini|llama)\b[^.]{0,40}\b(?:must|should|shall)\b/i,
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

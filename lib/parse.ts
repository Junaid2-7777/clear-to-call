/**
 * Resume text extraction. PDF via unpdf, DOCX via mammoth, plus plain text.
 * Scanned (image-only) PDFs come back nearly empty; we report that clearly instead of guessing.
 */
// Vercel caps a request body at 4.5 MB, so stay under it (real resumes are far smaller).
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

export class ParseError extends Error {}

export function cleanText(s: string): string {
  return s
    .replace(/\r/g, "")
    .replace(/[ \t\u00A0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractResumeText(fileName: string, bytes: ArrayBuffer): Promise<string> {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new ParseError("File is larger than 4 MB.");
  const lower = fileName.toLowerCase();
  let text = "";

  if (lower.endsWith(".pdf")) {
    const { getDocumentProxy, extractText } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const res = await extractText(pdf, { mergePages: false });
    text = (res.text as string[]).join("\n\n");
  } else if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    text = res.value;
  } else if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    text = new TextDecoder().decode(bytes);
  } else {
    throw new ParseError("Unsupported file type. Upload PDF, DOCX or TXT.");
  }

  text = cleanText(text);
  if (text.length < 200) {
    throw new ParseError("Couldn't read enough text. It may be a scanned image PDF (OCR isn't supported yet).");
  }
  return text;
}

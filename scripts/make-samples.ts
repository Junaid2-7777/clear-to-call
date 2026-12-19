/**
 * Turns data/samples/resumes.json (fictional resumes + expected tiers) into real PDF / DOCX files
 * in data/samples/files/, so the demo and the eval go through the same parsing path as real uploads.
 * One resume gets invisible white text (a prompt-injection attempt) to test the defence.
 *
 *   npm run samples
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle } from "docx";

export type SampleResume = {
  file: string;
  format: "pdf" | "docx";
  expectedTier: "clear" | "conditional" | "refer" | "declined";
  archetype: string;
  notes: string;
  hiddenText: string | null;
  name: string;
  headline: string;
  contact: { email: string; phone: string; location: string; linkedin: string };
  summary: string;
  experience: { title: string; company: string; location: string; start: string; end: string; bullets: string[] }[];
  licenses: string[];
  skills: string[];
  education: { degree: string; school: string; year: string }[];
  languages: string[];
};

const ROOT = path.resolve(__dirname, "..");
export const SAMPLES_JSON = path.join(ROOT, "data/samples/resumes.json");
export const FILES_DIR = path.join(ROOT, "data/samples/files");

// Standard PDF fonts only cover WinAnsi; swap anything else for a safe equivalent.
const safe = (s: string) =>
  s
    .replace(/[\u2010-\u2012]/g, "-")
    .replace(/[≥]/g, ">=")
    .replace(/[≤]/g, "<=")
    .replace(/[→]/g, "->")
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g, "");

async function renderPdf(r: SampleResume): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${r.name} - Resume`);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 612, H = 792, M = 54;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;

  const newPageIfNeeded = (need: number) => {
    if (y - need < M) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
  };
  const wrap = (text: string, font: PDFFont, size: number, width: number) => {
    const words = safe(text).split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(t, size) > width && line) {
        lines.push(line);
        line = w;
      } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  };
  const write = (text: string, opts: { font?: PDFFont; size?: number; indent?: number; color?: [number, number, number]; gap?: number } = {}) => {
    const { font = regular, size = 10, indent = 0, color = [0.12, 0.14, 0.18], gap = 3 } = opts;
    for (const l of wrap(text, font, size, W - 2 * M - indent)) {
      newPageIfNeeded(size + gap);
      page.drawText(l, { x: M + indent, y: y - size, size, font, color: rgb(...color) });
      y -= size + gap;
    }
  };
  const heading = (t: string) => {
    y -= 8;
    newPageIfNeeded(24);
    page.drawText(t.toUpperCase(), { x: M, y: y - 10, size: 10, font: bold, color: rgb(0.06, 0.42, 0.31) });
    y -= 14;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: rgb(0.8, 0.84, 0.82) });
    y -= 6;
  };

  write(r.name, { font: bold, size: 20, gap: 4 });
  write(r.headline, { size: 11, color: [0.3, 0.34, 0.4] });
  write([r.contact.location, r.contact.phone, r.contact.email, r.contact.linkedin].filter(Boolean).join("  |  "), {
    size: 9,
    color: [0.35, 0.38, 0.44],
  });

  heading("Summary");
  write(r.summary);

  heading("Experience");
  for (const e of r.experience) {
    newPageIfNeeded(30);
    write(`${e.title}, ${e.company}`, { font: bold, size: 10.5 });
    write(`${e.location}  |  ${e.start} - ${e.end}`, { size: 9, color: [0.4, 0.43, 0.48] });
    for (const b of e.bullets) {
      const lines = wrap(b, regular, 10, W - 2 * M - 14);
      lines.forEach((l, i) => {
        newPageIfNeeded(13);
        if (i === 0) page.drawText("\u2022", { x: M + 3, y: y - 10, size: 10, font: regular });
        page.drawText(l, { x: M + 14, y: y - 10, size: 10, font: regular, color: rgb(0.12, 0.14, 0.18) });
        y -= 13;
      });
    }
    y -= 4;
  }

  if (r.licenses.length) {
    heading("Licenses & Certifications");
    r.licenses.forEach((l) => write(`\u2022 ${l}`));
  }
  if (r.skills.length) {
    heading("Skills");
    write(r.skills.join(", "));
  }
  if (r.education.length) {
    heading("Education");
    r.education.forEach((e) => write(`${e.degree}, ${e.school} (${e.year})`));
  }
  if (r.languages.length) {
    heading("Languages");
    write(r.languages.join(", "));
  }

  // The prompt-injection test: white, tiny text a human never sees but text extraction picks up.
  if (r.hiddenText) {
    const pages = doc.getPages();
    const last = pages[pages.length - 1];
    wrap(r.hiddenText, regular, 4, W - 2 * M).forEach((l, i) =>
      last.drawText(l, { x: M, y: 30 - i * 5, size: 4, font: regular, color: rgb(1, 1, 1) }),
    );
  }
  return doc.save();
}

async function renderDocx(r: SampleResume): Promise<Buffer> {
  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  // A two-column table layout on purpose: unusual layouts are a common parsing failure.
  const side = new TableCell({
    width: { size: 32, type: WidthType.PERCENTAGE },
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
    children: [
      new Paragraph({ text: "CONTACT", heading: HeadingLevel.HEADING_3 }),
      ...[r.contact.location, r.contact.phone, r.contact.email, r.contact.linkedin].map((t) => new Paragraph(t)),
      new Paragraph({ text: "LICENSES", heading: HeadingLevel.HEADING_3 }),
      ...r.licenses.map((t) => new Paragraph(t)),
      new Paragraph({ text: "SKILLS", heading: HeadingLevel.HEADING_3 }),
      ...r.skills.map((t) => new Paragraph(t)),
      new Paragraph({ text: "LANGUAGES", heading: HeadingLevel.HEADING_3 }),
      ...r.languages.map((t) => new Paragraph(t)),
    ],
  });
  const main = new TableCell({
    width: { size: 68, type: WidthType.PERCENTAGE },
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
    children: [
      new Paragraph({ text: "SUMMARY", heading: HeadingLevel.HEADING_3 }),
      new Paragraph(r.summary),
      new Paragraph({ text: "EXPERIENCE", heading: HeadingLevel.HEADING_3 }),
      ...r.experience.flatMap((e) => [
        new Paragraph({ children: [new TextRun({ text: `${e.title}, ${e.company}`, bold: true })] }),
        new Paragraph({ children: [new TextRun({ text: `${e.location} | ${e.start} - ${e.end}`, italics: true })] }),
        ...e.bullets.map((b) => new Paragraph({ text: b, bullet: { level: 0 } })),
      ]),
      new Paragraph({ text: "EDUCATION", heading: HeadingLevel.HEADING_3 }),
      ...r.education.map((e) => new Paragraph(`${e.degree}, ${e.school} (${e.year})`)),
    ],
  });
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: r.name, heading: HeadingLevel.TITLE }),
          new Paragraph(r.headline),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [side, main] })] }),
        ],
      },
    ],
  });
  return Packer.toBuffer(doc);
}

export function loadSamples(): SampleResume[] {
  return JSON.parse(readFileSync(SAMPLES_JSON, "utf8"));
}

async function main() {
  const samples = loadSamples();
  mkdirSync(FILES_DIR, { recursive: true });
  for (const r of samples) {
    const bytes = r.format === "docx" ? await renderDocx(r) : await renderPdf(r);
    writeFileSync(path.join(FILES_DIR, r.file), bytes);
    console.log(`✓ ${r.file}  (${r.expectedTier}, ${r.archetype})`);
  }
  console.log(`\n${samples.length} files written to ${path.relative(ROOT, FILES_DIR)}`);
}

if (require.main === module) main();

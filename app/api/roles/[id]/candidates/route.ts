import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Candidate, Role, toCandidateDTO } from "@/lib/models";
import { extractResumeText, ParseError } from "@/lib/parse";
import { screenText } from "@/lib/pipeline/screen";
import { sha } from "@/lib/hash";
import { allow, errorResponse, fail, friendlyError, ndjson } from "@/lib/http";

export const maxDuration = 300;
const MAX_CANDIDATES_PER_ROLE = 40;
/** A row still "processing" after this long was cut off (function timeout) and no longer counts. */
const STUCK_AFTER_MS = 10 * 60_000;

/**
 * Screen ONE resume (multipart field "file"). The client uploads files a few at a time.
 * Responds with a stream of progress lines, then the saved candidate.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/roles/[id]/candidates">) {
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return fail("Role not found.", 404);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("No file uploaded.");

  let role: any;
  try {
    await db();
    role = await Role.findById(id).lean<any>();
    if (!role) return fail("Role not found.", 404);
    if (role.isDemo) return fail("The demo template is read-only. Open your own copy from /app.", 403);
    const counted = await Candidate.countDocuments({
      roleId: id,
      $or: [{ status: { $ne: "processing" } }, { createdAt: { $gt: new Date(Date.now() - STUCK_AFTER_MS) } }],
    });
    if (counted >= MAX_CANDIDATES_PER_ROLE)
      return fail(`This role already has ${MAX_CANDIDATES_PER_ROLE} candidates (demo limit).`);
    if (!(await allow(req, "screen", 200, 60))) return fail("Too many uploads from this network. Try again later.", 429);
  } catch (e) {
    return errorResponse(e);
  }

  const bytes = await file.arrayBuffer();

  return ndjson(async (send) => {
    send({ step: "parsing" });
    let text: string;
    try {
      text = await extractResumeText(file.name, bytes);
    } catch (e) {
      const msg = e instanceof ParseError ? e.message : "Couldn't read this file.";
      const doc = await Candidate.create({ roleId: id, fileName: file.name, status: "error", error: msg });
      send({ done: true, candidate: toCandidateDTO(doc.toObject()) });
      return;
    }

    const doc = await Candidate.create({ roleId: id, fileName: file.name, status: "processing", text, textHash: sha(text) });
    try {
      const out = await screenText({
        text,
        roleTitle: role.title,
        scorecard: role.scorecard,
        onStep: (step) => send({ step }),
      });
      send({ step: "saving" });
      Object.assign(doc, { ...out, status: "done" });
      await doc.save();
    } catch (e) {
      console.error(e);
      doc.status = "error";
      doc.error = friendlyError(e).message;
      await doc.save();
    }
    send({ done: true, candidate: toCandidateDTO(doc.toObject()) });
  });
}

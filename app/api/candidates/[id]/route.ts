import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Candidate, Role, toCandidateDTO } from "@/lib/models";
import { screenText } from "@/lib/pipeline/screen";
import { fail, json, errorResponse, ndjson } from "@/lib/http";

export const maxDuration = 300;

export async function DELETE(_req: Request, ctx: RouteContext<"/api/candidates/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Not found.", 404);
    await db();
    await Candidate.deleteOne({ _id: id });
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Re-screen against the role's current scorecard (after knockouts/criteria changed). Streams progress. */
export async function POST(_req: Request, ctx: RouteContext<"/api/candidates/[id]">) {
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return fail("Not found.", 404);
  await db();
  const doc = await Candidate.findById(id);
  if (!doc || !doc.text) return fail("Candidate not found or has no text.", 404);
  const role = await Role.findById(doc.roleId).lean<any>();
  if (!role) return fail("Role not found.", 404);

  return ndjson(async (send) => {
    try {
      const out = await screenText({
        text: doc.text,
        roleTitle: role.title,
        scorecard: role.scorecard,
        existingProfile: doc.profile,
        onStep: (step) => send({ step }),
      });
      Object.assign(doc, { ...out, status: "done", error: null });
    } catch (e) {
      doc.status = "error";
      doc.error = e instanceof Error ? e.message.slice(0, 300) : "Screening failed.";
    }
    await doc.save();
    send({ done: true, candidate: toCandidateDTO(doc.toObject()) });
  });
}

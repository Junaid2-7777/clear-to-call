import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Candidate, Role, toCandidateDTO } from "@/lib/models";
import { screenText } from "@/lib/pipeline/screen";
import { allow, fail, friendlyError, json, errorResponse, ndjson } from "@/lib/http";

export const maxDuration = 300;

export async function DELETE(_req: Request, ctx: RouteContext<"/api/candidates/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Not found.", 404);
    await db();
    const doc = await Candidate.findById(id, { roleId: 1 }).lean<any>();
    if (!doc) return json({ ok: true });
    if (await Role.exists({ _id: doc.roleId, isDemo: true })) return fail("The demo template is read-only.", 403);
    await Candidate.deleteOne({ _id: id });
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Re-screen against the role's current scorecard (after knockouts/criteria changed). Streams progress. */
export async function POST(req: Request, ctx: RouteContext<"/api/candidates/[id]">) {
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return fail("Not found.", 404);
  let doc: any;
  let role: any;
  try {
    await db();
    doc = await Candidate.findById(id);
    if (!doc || !doc.text) return fail("Candidate not found or has no text.", 404);
    role = await Role.findById(doc.roleId).lean<any>();
    if (!role) return fail("Role not found.", 404);
    if (role.isDemo) return fail("The demo template is read-only.", 403);
    if (!(await allow(req, "rescreen", 100, 60))) return fail("Too many re-screens from this network. Try again later.", 429);
  } catch (e) {
    return errorResponse(e);
  }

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
      console.error(e);
      doc.status = "error";
      doc.error = friendlyError(e).message;
    }
    await doc.save();
    send({ done: true, candidate: toCandidateDTO(doc.toObject()) });
  });
}

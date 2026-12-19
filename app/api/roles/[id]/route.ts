import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { Candidate, Role, toCandidateDTO, toRoleDTO } from "@/lib/models";
import { criteriaHash } from "@/lib/hash";
import { errorResponse, fail, json } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/roles/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Role not found.", 404);
    await db();
    const role = await Role.findById(id).lean();
    if (!role) return fail("Role not found.", 404);
    const candidates = await Candidate.find({ roleId: id }).sort({ createdAt: 1 }).lean();
    return json({ role: toRoleDTO(role), candidates: candidates.map(toCandidateDTO) });
  } catch (e) {
    return errorResponse(e);
  }
}

const ScorecardInput = z.object({
  knockouts: z.array(z.object({ id: z.string(), label: z.string().min(1), description: z.string() })).max(6),
  criteria: z
    .array(z.object({ id: z.string(), label: z.string().min(1), description: z.string(), weight: z.number().min(0).max(10) }))
    .min(1)
    .max(8),
  niceToHaves: z.array(z.object({ id: z.string(), label: z.string().min(1) })).max(8),
  keywords: z.array(z.string()).max(40),
});

/** Save scorecard edits. Weight-only changes keep the same criteriaHash, so nothing needs re-screening. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/roles/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Role not found.", 404);
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (body.title) update.title = String(body.title).slice(0, 120);
    if (body.scorecard) {
      const parsed = ScorecardInput.safeParse(body.scorecard);
      if (!parsed.success) return fail("Invalid scorecard: " + parsed.error.issues[0]?.message);
      update.scorecard = parsed.data;
      update.criteriaHash = criteriaHash(parsed.data);
    }
    await db();
    const role = await Role.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!role) return fail("Role not found.", 404);
    return json({ role: toRoleDTO(role) });
  } catch (e) {
    return errorResponse(e);
  }
}

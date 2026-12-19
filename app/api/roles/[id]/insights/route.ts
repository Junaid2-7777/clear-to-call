import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Candidate, Role, toCandidateDTO } from "@/lib/models";
import { buildInsights } from "@/lib/services";
import { errorResponse, fail, json } from "@/lib/http";

export const maxDuration = 120;

export async function POST(_req: Request, ctx: RouteContext<"/api/roles/[id]/insights">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Role not found.", 404);
    await db();
    const role = await Role.findById(id).lean<any>();
    if (!role) return fail("Role not found.", 404);
    const candidates = (await Candidate.find({ roleId: id, status: "done" }).lean()).map(toCandidateDTO);
    if (candidates.length < 3) return fail("Screen at least 3 candidates to get pool insights.");
    const insights = await buildInsights(role.scorecard, candidates);
    await Role.updateOne({ _id: id }, { $set: { insights } });
    return json({ insights });
  } catch (e) {
    return errorResponse(e);
  }
}

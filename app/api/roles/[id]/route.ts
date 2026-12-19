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

const itemId = z.string().min(1).max(40);
const label = z.string().trim().min(1).max(200);
const description = z.string().max(1000);
const unique = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length;

const ScorecardInput = z
  .object({
    knockouts: z.array(z.object({ id: itemId, label, description })).max(6),
    criteria: z.array(z.object({ id: itemId, label, description, weight: z.number().min(0).max(10) })).min(1).max(8),
    niceToHaves: z.array(z.object({ id: itemId, label })).max(8),
    keywords: z.array(z.string().trim().min(1).max(60)).max(40),
  })
  .refine((c) => unique([...c.knockouts, ...c.criteria, ...c.niceToHaves]), "Each item needs its own id.")
  .refine((c) => c.criteria.some((x) => x.weight > 0), "At least one criterion needs a weight above 0.");

/** Save scorecard edits. Weight-only changes keep the same criteriaHash, so nothing needs re-screening. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/roles/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Role not found.", 404);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail("Invalid request body.");
    const update: Record<string, unknown> = {};
    if (body.title) update.title = String(body.title).slice(0, 120);
    if (body.scorecard) {
      const parsed = ScorecardInput.safeParse(body.scorecard);
      if (!parsed.success) return fail("Invalid scorecard: " + parsed.error.issues[0]?.message);
      update.scorecard = parsed.data;
      update.criteriaHash = criteriaHash(parsed.data);
    }
    await db();
    const role = await Role.findOneAndUpdate({ _id: id, isDemo: { $ne: true } }, { $set: update }, { returnDocument: "after" }).lean();
    if (!role) return fail("Role not found.", 404);
    return json({ role: toRoleDTO(role) });
  } catch (e) {
    return errorResponse(e);
  }
}

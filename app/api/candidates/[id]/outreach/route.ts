import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { Candidate, Role } from "@/lib/models";
import { callJSON, MODELS } from "@/lib/llm";
import { OUTREACH_SYSTEM, outreachUser } from "@/prompts/outreach";
import { allow, errorResponse, fail, json } from "@/lib/http";

export const maxDuration = 60;

const EmailSchema = z.object({ subject: z.string(), body: z.string() });

/** Draft an invite or decline email for one candidate. Nothing is sent: the recruiter copies it. */
export async function POST(req: Request, ctx: RouteContext<"/api/candidates/[id]/outreach">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Not found.", 404);
    const { kind } = await req.json().catch(() => ({}));
    if (kind !== "invite" && kind !== "decline") return fail("kind must be invite or decline");
    await db();
    if (!(await allow(req, "outreach", 60, 60))) return fail("Too many requests. Try again later.", 429);
    const c = await Candidate.findById(id).lean<any>();
    if (!c?.screening) return fail("Candidate not found.", 404);
    const role = await Role.findById(c.roleId).lean<any>();
    const firstName = c.profile?.name ? String(c.profile.name).split(/\s+/)[0] : null;
    const { data } = await callJSON({
      model: MODELS.fast,
      system: OUTREACH_SYSTEM,
      user: outreachUser(kind, role?.title ?? "the role", firstName, c.screening.strengths ?? [], c.screening.summary ?? ""),
      schema: EmailSchema,
      name: "outreach_email",
      maxTokens: 800,
    });
    return json({ email: data, to: c.profile?.email ?? null });
  } catch (e) {
    return errorResponse(e);
  }
}

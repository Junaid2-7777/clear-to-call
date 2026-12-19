import { db } from "@/lib/db";
import { Role, toRoleDTO } from "@/lib/models";
import { draftScorecard } from "@/lib/services";
import { criteriaHash } from "@/lib/hash";
import { allow, errorResponse, fail, json } from "@/lib/http";

export const maxDuration = 120;

/** Intake: paste a JD → the agent drafts a scorecard → a new Role. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const jd = String(body.jd ?? "").trim();
    if (jd.length < 80) return fail("Paste a full job description (at least a few sentences).");
    if (jd.length > 15000) return fail("That job description is too long (15,000 characters max).");

    await db();
    if (!(await allow(req, "roles", 15, 60))) return fail("Too many new roles from this network. Try again later.", 429);

    const draft = await draftScorecard(jd);
    const role = await Role.create({
      title: String(body.title || draft.title).slice(0, 120),
      jd,
      summary: draft.summary,
      scorecard: draft.scorecard,
      criteriaHash: criteriaHash(draft.scorecard),
    });
    return json({ role: toRoleDTO(role.toObject()) });
  } catch (e) {
    return errorResponse(e);
  }
}

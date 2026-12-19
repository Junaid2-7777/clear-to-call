import { db } from "@/lib/db";
import { Candidate, Role } from "@/lib/models";
import { allow, errorResponse, fail, json } from "@/lib/http";

/**
 * "Try the demo role": copy the pre-screened demo role (and its candidates) into a fresh role,
 * so every visitor gets their own copy to play with. No LLM calls, so it's instant and can't fail on quota.
 */
export async function POST(req: Request) {
  try {
    await db();
    const body = (await req.json().catch(() => null)) ?? {};
    const preset = String((body as { preset?: unknown }).preset || "loan-officer");
    const template =
      (await Role.findOne({ isDemo: true, demoKey: preset }).sort({ createdAt: -1 }).lean<any>()) ??
      (await Role.findOne({ isDemo: true }).sort({ createdAt: -1 }).lean<any>());
    if (!template) return fail("The demo role hasn't been seeded yet. Run `npm run seed`.", 404);
    if (!(await allow(req, "demo", 30, 60))) return fail("Too many demo copies from this network. Try again later.", 429);

    const { _id, createdAt, updatedAt, ...rest } = template;
    const copy = await Role.create({ ...rest, isDemo: false });
    const cands = await Candidate.find({ roleId: _id }).lean<any[]>();
    if (cands.length) {
      await Candidate.insertMany(
        cands.map(({ _id: _c, createdAt: ca, updatedAt: _u, ...c }) => ({ ...c, roleId: copy._id, createdAt: ca })),
      );
    }
    return json({ id: String(copy._id) });
  } catch (e) {
    return errorResponse(e);
  }
}

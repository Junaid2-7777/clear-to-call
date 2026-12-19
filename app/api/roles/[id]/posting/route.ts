import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Role } from "@/lib/models";
import { buildPosting } from "@/lib/services";
import { allow, errorResponse, fail, json } from "@/lib/http";
import type { PostingInputs } from "@/lib/types";

export const maxDuration = 180;

export async function POST(req: Request, ctx: RouteContext<"/api/roles/[id]/posting">) {
  try {
    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return fail("Role not found.", 404);
    const body = await req.json().catch(() => ({}));
    const s = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
    const inputs: PostingInputs = {
      company: s(body.company),
      location: s(body.location),
      workplace: (["onsite", "hybrid", "remote"].includes(body.workplace) ? body.workplace : "") as PostingInputs["workplace"],
      salary: s(body.salary),
      applyUrl: s(body.applyUrl, 300),
      region: (["us", "india", "global"].includes(body.region) ? body.region : "us") as PostingInputs["region"],
    };
    await db();
    if (!(await allow(req, "posting", 20, 60))) return fail("Too many requests. Try again later.", 429);
    const role = await Role.findById(id).lean<any>();
    if (!role) return fail("Role not found.", 404);
    const posting = await buildPosting(role, inputs);
    await Role.updateOne({ _id: id }, { $set: { posting } });
    return json({ posting });
  } catch (e) {
    return errorResponse(e);
  }
}

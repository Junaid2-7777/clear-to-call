import mongoose, { Schema, type Model } from "mongoose";
import type { CandidateDTO, RoleDTO } from "./types";

// Nested results are stored as plain objects (Mixed). Their shape is enforced by the Zod schemas in
// lib/schemas.ts before saving, so we don't duplicate it here.

const RoleSchema = new Schema(
  {
    title: { type: String, required: true },
    jd: { type: String, required: true },
    summary: { type: String, default: "" },
    scorecard: { type: Schema.Types.Mixed, required: true },
    criteriaHash: { type: String, required: true },
    isDemo: { type: Boolean, default: false },
    demoKey: { type: String, default: null },
    insights: { type: Schema.Types.Mixed, default: null },
    posting: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, minimize: false },
);

const CandidateSchema = new Schema(
  {
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true, index: true },
    fileName: { type: String, required: true },
    status: { type: String, enum: ["processing", "done", "error"], default: "processing" },
    error: { type: String, default: null },
    text: { type: String, default: "" },
    redactedText: { type: String, default: "" },
    textHash: { type: String, index: true },
    criteriaHash: { type: String, default: "" },
    profile: { type: Schema.Types.Mixed, default: null },
    screening: { type: Schema.Types.Mixed, default: null },
    keywordHits: { type: [String], default: [] },
    injectionMatches: { type: [String], default: [] },
    llm: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, minimize: false },
);

/** Screening results cached by (redacted text + scorecard + prompt version). Re-runs cost nothing. */
const ScreenCacheSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    profile: { type: Schema.Types.Mixed },
    screening: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

/** Simple per-IP counters for abuse protection on the public demo. */
const RateSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, index: { expires: 0 } },
});

export const Role: Model<any> = mongoose.models.Role || mongoose.model("Role", RoleSchema);
export const Candidate: Model<any> = mongoose.models.Candidate || mongoose.model("Candidate", CandidateSchema);
export const ScreenCache: Model<any> = mongoose.models.ScreenCache || mongoose.model("ScreenCache", ScreenCacheSchema);
export const Rate: Model<any> = mongoose.models.Rate || mongoose.model("Rate", RateSchema);

/** Convert a lean Mongo document into the JSON shape the client uses. */
export function toRoleDTO(doc: any): RoleDTO {
  return {
    _id: String(doc._id),
    title: doc.title,
    jd: doc.jd,
    summary: doc.summary ?? "",
    scorecard: doc.scorecard,
    criteriaHash: doc.criteriaHash,
    isDemo: Boolean(doc.isDemo),
    insights: doc.insights ?? null,
    posting: doc.posting ?? null,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export function toCandidateDTO(doc: any): CandidateDTO {
  return {
    _id: String(doc._id),
    roleId: String(doc.roleId),
    fileName: doc.fileName,
    // A row left "processing" for 10+ minutes was cut off by a timeout: show it as an error the user can remove.
    ...(doc.status === "processing" && Date.now() - new Date(doc.createdAt).getTime() > 10 * 60_000
      ? { status: "error" as const, error: "Screening was interrupted. Remove this file and upload it again." }
      : { status: doc.status, error: doc.error ?? null }),
    text: doc.text ?? "",
    redactedText: doc.redactedText ?? "",
    criteriaHash: doc.criteriaHash ?? "",
    profile: doc.profile ?? null,
    screening: doc.screening ?? null,
    keywordHits: doc.keywordHits ?? [],
    injectionMatches: doc.injectionMatches ?? [],
    llm: doc.llm ?? null,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

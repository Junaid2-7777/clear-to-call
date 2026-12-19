import { ImageResponse } from "next/og";
import { BRAND, HANDSET_PATH, TICK_PATH } from "@/components/brand/Logo";

export const alt = "Clear to Call: know who to call first. A phone handset with a tick, beside a shortlist of candidates.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ROWS: [string, string, string][] = [
  ["CLEAR TO CALL", "Candidate 01", "100"],
  ["CLEAR TO CALL", "Candidate 02", "94"],
  ["CONDITIONAL", "Candidate 07", "84"],
  ["REFER", "Candidate 12", "39"],
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: BRAND.night,
          color: BRAND.paper,
          padding: "72px 80px",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="64" height="64" viewBox="0 0 24 24">
              <path d={HANDSET_PATH} fill={BRAND.paper} stroke={BRAND.paper} strokeWidth="1.1" strokeLinejoin="round" />
              <path d={TICK_PATH} fill="none" stroke={BRAND.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Clear to Call</span>
          </div>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3.5, lineHeight: 1, marginTop: 56 }}>Know who to call first.</div>
          <div style={{ fontSize: 30, color: "#9c9895", marginTop: 28, lineHeight: 1.35 }}>
            A shortlist from a pile of resumes, with a quote from the resume behind every score.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 380 }}>
          {ROWS.map(([tier, name, score]) => (
            <div
              key={name}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: BRAND.paper,
                color: BRAND.ink,
                borderRadius: 18,
                padding: "18px 22px",
                opacity: tier === "REFER" ? 0.55 : 1,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 15, letterSpacing: 2, color: tier === "CLEAR TO CALL" ? BRAND.signal : "#5e5a57" }}>{tier}</span>
                <span style={{ fontSize: 26, fontWeight: 600 }}>{name}</span>
              </div>
              <span style={{ fontSize: 34, fontWeight: 700 }}>{score}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}

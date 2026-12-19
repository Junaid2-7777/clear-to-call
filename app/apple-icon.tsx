import { ImageResponse } from "next/og";
import { BRAND, HANDSET_PATH, TICK_PATH } from "@/components/brand/Logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND.night }}>
        <svg width="120" height="120" viewBox="0 0 24 24">
          <path d={HANDSET_PATH} fill={BRAND.paper} stroke={BRAND.paper} strokeWidth="1.1" strokeLinejoin="round" />
          <path d={TICK_PATH} fill="none" stroke={BRAND.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}

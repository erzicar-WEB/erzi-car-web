import { ImageResponse } from "next/og";
import { LOGO_COLOR, LOGO_H, LOGO_PATH, LOGO_W } from "@/components/ui/logo-path";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const w = 140;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}>
        <svg width={w} height={Math.round((w * LOGO_H) / LOGO_W)} viewBox={`0 0 ${LOGO_W} ${LOGO_H}`}>
          <path fill={LOGO_COLOR} fillRule="evenodd" d={LOGO_PATH} />
        </svg>
      </div>
    ),
    size
  );
}

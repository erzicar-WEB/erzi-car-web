import { ImageResponse } from "next/og";
import { LOGO_COLOR, LOGO_H, LOGO_PATH, LOGO_W } from "@/components/ui/logo-path";

export const alt = "ERZİ Oto Aksesuar — Araca özel oto paspas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#f5f5f7", color: "#111" }}>
        <svg width={176} height={Math.round((176 * LOGO_H) / LOGO_W)} viewBox={`0 0 ${LOGO_W} ${LOGO_H}`}>
          <path fill={LOGO_COLOR} fillRule="evenodd" d={LOGO_PATH} />
        </svg>
        <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2, marginTop: 36 }}>Aracına özel. Tam oturur.</div>
        <div style={{ fontSize: 36, color: "#6e6e73", marginTop: 18 }}>ERZİ Oto Aksesuar · 8D tam havuzlu oto paspas</div>
        <div style={{ fontSize: 30, color: "#0071e3", marginTop: 40 }}>erzicar.com</div>
      </div>
    ),
    size
  );
}

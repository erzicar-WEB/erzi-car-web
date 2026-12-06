import { ImageResponse } from "next/og";

export const alt = "ERZİ Oto Aksesuar — Araca özel oto paspas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#f5f5f7", color: "#111" }}>
        <svg width="96" height="96" viewBox="0 0 48 48">
          <path fill="#111" fillRule="evenodd" d="M7 45C7 24.5 14.5 7 29 7c7.2 0 12.8 4 15.6 10.6 1.1 2.7.6 6-1.6 7.9-.4-2.8-2.3-4.5-5.2-4.5h-6.4c-3.3 0-5.1 2.3-5.1 5.6 0 6.6 2.9 13 7.3 18.4H7Zm25.7-27.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z" />
        </svg>
        <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2, marginTop: 36 }}>Aracına özel. Tam oturur.</div>
        <div style={{ fontSize: 36, color: "#6e6e73", marginTop: 18 }}>ERZİ Oto Aksesuar · 8D tam havuzlu oto paspas</div>
        <div style={{ fontSize: 30, color: "#0071e3", marginTop: 40 }}>erzicar.com</div>
      </div>
    ),
    size
  );
}

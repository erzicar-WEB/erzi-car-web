import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#111" }}>
        <svg width="128" height="128" viewBox="0 0 48 48">
          <path fill="#fff" fillRule="evenodd" d="M7 45C7 24.5 14.5 7 29 7c7.2 0 12.8 4 15.6 10.6 1.1 2.7.6 6-1.6 7.9-.4-2.8-2.3-4.5-5.2-4.5h-6.4c-3.3 0-5.1 2.3-5.1 5.6 0 6.6 2.9 13 7.3 18.4H7Zm25.7-27.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z" />
          <path fill="none" stroke="#111" strokeWidth="2.2" strokeLinecap="round" d="M14.5 31c3.5-1.2 6.6-3.6 8.6-7.2M12.5 38.5c4.6-1.1 8.6-3.6 11.1-7.6" />
        </svg>
      </div>
    ),
    size
  );
}

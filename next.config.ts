import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 2048],
    imageSizes: [64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }],
  },
  async redirects() {
    return [
      { source: "/category/all-products", destination: "/urunler", permanent: true },
      { source: "/category/oto-paspas", destination: "/kategori/oto-paspas", permanent: true },
      { source: "/category/:slug*", destination: "/urunler", permanent: true },
      { source: "/shop", destination: "/urunler", permanent: true },
      { source: "/hakkında", destination: "/hakkimizda", permanent: true },
      { source: "/hakk%C4%B1nda", destination: "/hakkimizda", permanent: true },
      { source: "/iletişim", destination: "/iletisim", permanent: true },
      { source: "/ileti%C5%9Fim", destination: "/iletisim", permanent: true },
      { source: "/cart-page", destination: "/sepet", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;

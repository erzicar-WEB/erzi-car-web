import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Eski Wix ürün adreslerini (/product-page/...) yeni ürün sayfasına 301 ile yönlendirir. */
async function legacyRedirect(req: NextRequest) {
  const raw = decodeURIComponent(req.nextUrl.pathname.replace(/^\/product-page\//, "")).normalize("NFC");
  if (!URL_ || !raw) return NextResponse.redirect(new URL("/urunler", req.url), 301);
  try {
    const res = await fetch(`${URL_}/rest/v1/products?select=slug&is_active=eq.true&legacy_slugs=cs.${encodeURIComponent(`{"${raw.replace(/"/g, "")}"}`)}&limit=1`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    });
    const rows = (await res.json()) as { slug: string }[];
    if (Array.isArray(rows) && rows[0]?.slug) return NextResponse.redirect(new URL(`/urun/${rows[0].slug}`, req.url), 301);
  } catch {}
  return NextResponse.redirect(new URL("/urunler", req.url), 301);
}

/** Admin oturumunu yeniler ve giriş yapmamış kullanıcıyı giriş sayfasına yönlendirir. */
async function adminGuard(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (!URL_ || !KEY) return res;
  const supabase = createServerClient(URL_, KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const isLogin = req.nextUrl.pathname === "/admin/giris";
  if (!data.user && !isLogin) {
    const url = new URL("/admin/giris", req.url);
    return NextResponse.redirect(url);
  }
  return res;
}

export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/product-page/")) return legacyRedirect(req);
  return adminGuard(req);
}

export const config = {
  matcher: ["/product-page/:path*", "/admin/:path*"],
};

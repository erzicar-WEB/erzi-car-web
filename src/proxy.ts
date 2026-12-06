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

/** Oturumu yeniler; giriş yapmamış kullanıcıyı ilgili giriş sayfasına yönlendirir (admin ve müşteri ayrı). */
async function sessionGuard(req: NextRequest) {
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
  const path = req.nextUrl.pathname;
  if (path.startsWith("/admin")) {
    if (!data.user && path !== "/admin/giris") return NextResponse.redirect(new URL("/admin/giris", req.url));
    return res;
  }
  // Müşteri alanı: /hesabim ve /sifre-yenile oturum ister; giriş/kayıt sayfaları oturum varsa hesaba gider.
  if (path.startsWith("/hesabim") || path === "/sifre-yenile") {
    if (!data.user) {
      const url = new URL("/giris", req.url);
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
    return res;
  }
  if ((path === "/giris" || path === "/kayit") && data.user) return NextResponse.redirect(new URL("/hesabim", req.url));
  return res;
}

export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/product-page/")) return legacyRedirect(req);
  return sessionGuard(req);
}

export const config = {
  matcher: ["/product-page/:path*", "/admin/:path*", "/hesabim/:path*", "/hesabim", "/sifre-yenile", "/giris", "/kayit"],
};

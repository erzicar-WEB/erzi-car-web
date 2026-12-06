// Üretici kataloğu (PDF) görsellerini Supabase Storage'a yükler ve ürünlere bağlar.
// Kullanım (proje klasöründe):  node scripts/katalog/upload.mjs
// Gerekli: .env.local içinde NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY
// (Supabase panel → Project Settings → API → service_role). Anahtarı kimseyle paylaşmayın; .env.local git dışıdır.
// Tekrar çalıştırmak güvenlidir: yüklü dosyalar ve bağlı görseller atlanır.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) {
  console.error("Eksik: .env.local içine SUPABASE_SERVICE_ROLE_KEY ekleyin.");
  process.exit(1);
}
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const manifest = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "manifest.json"), "utf8"));
const publicUrl = (p) => `${URL_}/storage/v1/object/public/media/${p}`;

// 1) Dosyaları yükle (aynı dosya bir kez)
let up = 0, skip = 0;
for (const p of [...new Set(manifest.map((m) => m.path))]) {
  const file = path.join(import.meta.dirname, "images", path.basename(p));
  const r = await fetch(`${URL_}/storage/v1/object/media/${p}`, {
    method: "POST",
    headers: { ...H, "Content-Type": "image/webp", "Cache-Control": "max-age=31536000", "x-upsert": "false" },
    body: fs.readFileSync(file),
  });
  if (r.ok) up++;
  else if (r.status === 409 || (await r.text()).includes("already exists")) skip++;
  else throw new Error(`${p}: HTTP ${r.status}`);
}
console.log(`Storage: ${up} yüklendi, ${skip} zaten vardı`);

// 2) Ürünlere bağla (sku = KAT-xxx)
const skus = [...new Set(manifest.map((m) => m.sku))];
const prods = await (await fetch(`${URL_}/rest/v1/products?select=id,sku,product_images(url)&sku=in.(${skus.join(",")})`, { headers: H })).json();
const bySku = new Map(prods.map((p) => [p.sku, p]));
const rows = [];
for (const m of manifest) {
  const p = bySku.get(m.sku);
  if (!p) { console.warn("Ürün bulunamadı:", m.sku); continue; }
  const url = publicUrl(m.path);
  if (p.product_images.some((i) => i.url === url)) continue;
  rows.push({ product_id: p.id, url, alt: m.alt, width: m.w, height: m.h, kind: m.kind, sort: m.sort + p.product_images.length });
}
for (let i = 0; i < rows.length; i += 200) {
  const r = await fetch(`${URL_}/rest/v1/product_images`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(rows.slice(i, i + 200)) });
  if (!r.ok) throw new Error(`product_images: HTTP ${r.status} ${await r.text()}`);
}
console.log(`Ürün görselleri: ${rows.length} kayıt eklendi`);
console.log("Bitti. Sitedeki önbelleği yenilemek için admin panelinde herhangi bir ürünü kaydedin veya sunucuyu yeniden başlatın.");

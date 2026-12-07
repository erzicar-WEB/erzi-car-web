// Çince altyazısı kesilmiş temiz paspas görsellerini WebP'ye çevirip Storage'a yükler.
// Kullanım: node scripts/katalog/upload-temiz.mjs "<site-temiz-fotolar klasörünün üst klasörü>"
// Gerekli: .env.local içinde geçici olarak SUPABASE_SERVICE_ROLE_KEY (işten sonra silin).
// Çıktı: <klasör>/upload-result.json  →  [{ id, url, width, height }]. Veritabanı satırlarını bu betik değiştirmez.
// Eski dosyalar silinmez. Tekrar çalıştırmak güvenlidir (x-upsert).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) { console.error("Klasör yolu verin."); process.exit(1); }
const root = path.resolve(import.meta.dirname, "../..");
const env = Object.fromEntries(fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) { console.error("Eksik: .env.local içine geçici olarak SUPABASE_SERVICE_ROLE_KEY ekleyin."); process.exit(1); }
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

const mapping = JSON.parse(fs.readFileSync(path.join(src, "mapping.json"), "utf8"));
const out = [];
for (const m of mapping) {
  const brand = (m.old_urls?.[0]?.match(/\/media\/katalog\/([^/]+)\//) ?? [])[1] ?? "diger";
  const { data, info } = await sharp(path.join(src, m.file)).webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
  const p = `katalog/${brand}/temiz-${m.no}.webp`;
  const r = await fetch(`${URL_}/storage/v1/object/media/${p}`, {
    method: "POST",
    headers: { ...H, "Content-Type": "image/webp", "Cache-Control": "max-age=31536000", "x-upsert": "true" },
    body: data,
  });
  if (!r.ok) throw new Error(`${p}: HTTP ${r.status} ${await r.text()}`);
  const url = `${URL_}/storage/v1/object/public/media/${p}`;
  for (const id of m.replace_ids) out.push({ id, slug: m.slug, url, width: info.width, height: info.height });
}
fs.writeFileSync(path.join(src, "upload-result.json"), JSON.stringify(out, null, 1));
console.log(`Yüklendi: ${mapping.length} dosya, ${out.length} satır için sonuç yazıldı → upload-result.json`);

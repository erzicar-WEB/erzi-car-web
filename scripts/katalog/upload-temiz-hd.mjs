// Temiz paspas görsellerini 2x büyütüp (lanczos3 + hafif keskinleştirme) WebP q90 olarak yeni adrese yükler.
// Yeni adres (temiz-hd-NNN) önbellekteki eski görselin gösterilmesini önler. Eski dosyalar silinmez.
// Kullanım: node scripts/katalog/upload-temiz-hd.mjs "<mapping.json klasörü>"
// Gerekli: .env.local içinde geçici olarak SUPABASE_SERVICE_ROLE_KEY. Çıktı: <klasör>/upload-hd-result.json
// Veritabanı satırlarını bu betik değiştirmez (url güncellemesi ayrıca SQL ile yapılır).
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
  const img = sharp(path.join(src, m.file));
  const { width, height } = await img.metadata();
  const { data, info } = await img
    .resize(width * 2, height * 2, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.8, m1: 0.6, m2: 1.2 })
    .webp({ quality: 90, effort: 5 })
    .toBuffer({ resolveWithObject: true });
  const p = `katalog/${brand}/temiz-hd-${m.no}.webp`;
  const r = await fetch(`${URL_}/storage/v1/object/media/${p}`, {
    method: "POST",
    headers: { ...H, "Content-Type": "image/webp", "Cache-Control": "max-age=31536000", "x-upsert": "true" },
    body: data,
  });
  if (!r.ok) throw new Error(`${p}: HTTP ${r.status} ${await r.text()}`);
  out.push({
    old: `${URL_}/storage/v1/object/public/media/katalog/${brand}/temiz-${m.no}.webp`,
    url: `${URL_}/storage/v1/object/public/media/${p}`,
    width: info.width,
    height: info.height,
  });
}
fs.writeFileSync(path.join(src, "upload-hd-result.json"), JSON.stringify(out, null, 1));
console.log(`Yüklendi: ${out.length} dosya → upload-hd-result.json`);

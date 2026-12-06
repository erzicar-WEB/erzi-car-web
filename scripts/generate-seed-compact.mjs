// generate-seed.mjs ile aynı veriyi tek bir küme-tabanlı SQL olarak üretir (daha küçük, atomik).
import { readFileSync } from "node:fs";
import { slugify } from "./slugify.mjs";
const src = readFileSync(new URL("./generate-seed.mjs", import.meta.url), "utf8");
const raw = src.split("const RAW = `")[1].split("`;")[0].trim().split("\n");
const types = {
  P: ["8d-havuzlu-paspas", "8D Tam Havuzlu Pirinç Desen Oto Paspas", [["Yapı", "8D tam havuzlu"], ["Desen", "Pirinç"]]],
  P5: ["8d-havuzlu-paspas", "5D Tam Havuzlu Pirinç Desen Oto Paspas", [["Yapı", "5D tam havuzlu"], ["Desen", "Pirinç"]]],
  D: ["8d-havuzlu-paspas", "8D Tam Havuzlu Diamond Desen Oto Paspas", [["Yapı", "8D tam havuzlu"], ["Desen", "Diamond"]]],
  DS: ["8d-havuzlu-paspas", "8D Tam Havuzlu Diamond Siyah EVA Paspas", [["Yapı", "8D tam havuzlu"], ["Desen", "Diamond"], ["Malzeme", "EVA"], ["Renk", "Siyah"]]],
  E: ["eva-paspas", "7 mm Darı Deseni Beyaz EVA Oto Paspas", [["Malzeme", "EVA"], ["Kalınlık", "7 mm"], ["Desen", "Darı"], ["Renk", "Beyaz"]]],
  L: ["elmas-desen-paspas", "Elmas Desen Oto Paspas", [["Desen", "Elmas"]]],
  H: ["el-dikisli-paspas", "El Dikişli Oto Paspas", [["İşçilik", "El dikişli"]]],
  T: ["tpe-paspas", "TPE Oto Paspas", [["Malzeme", "TPE"]]],
};
const merged = new Map();
for (const l of raw) {
  const parts = l.split("|");
  if (parts.length === 7) parts.splice(3, 2, parts[4]);
  const [legacy, brand, model, label, years, type] = parts;
  const key = [brand, model, label, years, type].join("|");
  if (merged.has(key)) merged.get(key).legacy.push(legacy.normalize("NFC"));
  else merged.set(key, { legacy: [legacy.normalize("NFC")], brand, model, label, years, type });
}
const q = (v) => (v === null || v === undefined || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const used = new Set();
const rows = [];
let sort = 0;
for (const r of merged.values()) {
  const [cat, suffix] = types[r.type];
  const vehicle = [r.brand, r.model, r.label].filter(Boolean).join(" ") + (r.years ? ` (${r.years})` : "");
  const name = `${vehicle} ${suffix}`;
  let slug = slugify(name);
  for (let i = 2; used.has(slug); i++) slug = slugify(name) + "-" + i;
  used.add(slug);
  let yf = null, yt = null;
  if (r.years) { const m = r.years.match(/^(\d{4})(-(\d{4})?)?$/); yf = +m[1]; yt = m[2] ? (m[3] ? +m[3] : null) : +m[1]; }
  rows.push(`(${sort++},${q(slug)},${q(name)},${q(vehicle)},'${r.type}',${q(cat)},${q(r.brand)},${q(slugify(r.brand))},${q(r.model)},${q(slugify(r.model))},${yf ?? "null"},${yt ?? "null"},${q("{" + r.legacy.map((s) => '"' + s + '"').join(",") + "}")})`);
}
const specs = Object.entries(types).map(([k, [, , s]]) => `('${k}',${q(JSON.stringify(s.map(([label, value]) => ({ label, value }))))}::jsonb)`).join(",\n  ");
console.log(`-- Otomatik üretildi: scripts/generate-seed-compact.mjs — ${raw.length} Wix kaydı → ${merged.size} ürün
begin;
insert into public.categories (slug, name, description, sort) values
  ('oto-paspas', 'Oto Paspas', 'Araca özel kalıp, tam oturan oto paspasları.', 0)
on conflict (slug) do nothing;
insert into public.categories (slug, name, description, sort, parent_id)
select v.slug, v.name, v.description, v.sort, (select id from public.categories where slug = 'oto-paspas')
from (values
  ('8d-havuzlu-paspas', '8D Havuzlu Paspas', 'Tam havuzlu yapı ile zemini kenarlara kadar kaplayan paspaslar.', 1),
  ('eva-paspas', 'EVA Paspas', '7 mm darı desenli EVA paspaslar.', 2),
  ('elmas-desen-paspas', 'Elmas Desen Paspas', null, 3),
  ('el-dikisli-paspas', 'El Dikişli Paspas', null, 4),
  ('tpe-paspas', 'TPE Paspas', null, 5)
) as v(slug, name, description, sort)
on conflict (slug) do nothing;

create temp table seed_rows (sort int, slug text, name text, vehicle text, type text, cat text, brand text, brand_slug text, model text, model_slug text, year_from int, year_to int, legacy text[]) on commit drop;
insert into seed_rows values
${rows.join(",\n")};

create temp table seed_specs (type text, specs jsonb) on commit drop;
insert into seed_specs values
  ${specs};

insert into public.vehicle_brands (slug, name) select distinct brand_slug, brand from seed_rows on conflict (slug) do nothing;
insert into public.vehicle_models (brand_id, slug, name)
select distinct b.id, s.model_slug, s.model from seed_rows s join public.vehicle_brands b on b.slug = s.brand_slug
on conflict (brand_id, slug) do nothing;

insert into public.products (slug, legacy_slugs, name, short_description, description, category_id, price, specs, sort)
select s.slug, s.legacy, s.name,
  s.vehicle || ' için araca özel kalıp ' || substr(s.name, length(s.vehicle) + 2) || '.',
  'Araca özel olarak üretilmiş, tam kalıp yapısı sayesinde zemine birebir uyum sağlar. Kaymaz tabanı ile sabit durur, koku yapmaz ve su geçirmez.',
  c.id, 6199, sp.specs, s.sort
from seed_rows s join public.categories c on c.slug = s.cat join seed_specs sp on sp.type = s.type
on conflict (slug) do nothing;

insert into public.product_fitments (product_id, model_id, year_from, year_to)
select p.id, m.id, s.year_from, s.year_to
from seed_rows s
join public.products p on p.slug = s.slug
join public.vehicle_brands b on b.slug = s.brand_slug
join public.vehicle_models m on m.brand_id = b.id and m.slug = s.model_slug
on conflict do nothing;
commit;`);

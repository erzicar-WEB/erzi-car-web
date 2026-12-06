// Wix sitesindeki 136 ürün kaydından seed SQL üretir.
// Aynı marka/model/yıl/tipteki tekrar eden kayıtlar tek ürüne birleştirilir;
// eski adreslerin hepsi legacy_slugs içinde tutulur (301 yönlendirme için).
// Kullanım: node scripts/generate-seed.mjs > supabase/migrations/0002_seed.sql
import { slugify } from "./slugify.mjs";

const PRICE = 6199;

// tip kodu → kategori ve ad soneki
const TYPES = {
  P: { cat: "8d-havuzlu-paspas", suffix: "8D Tam Havuzlu Pirinç Desen Oto Paspas", specs: [["Yapı", "8D tam havuzlu"], ["Desen", "Pirinç"]] },
  P5: { cat: "8d-havuzlu-paspas", suffix: "5D Tam Havuzlu Pirinç Desen Oto Paspas", specs: [["Yapı", "5D tam havuzlu"], ["Desen", "Pirinç"]] },
  D: { cat: "8d-havuzlu-paspas", suffix: "8D Tam Havuzlu Diamond Desen Oto Paspas", specs: [["Yapı", "8D tam havuzlu"], ["Desen", "Diamond"]] },
  DS: { cat: "8d-havuzlu-paspas", suffix: "8D Tam Havuzlu Diamond Siyah EVA Paspas", specs: [["Yapı", "8D tam havuzlu"], ["Desen", "Diamond"], ["Malzeme", "EVA"], ["Renk", "Siyah"]] },
  E: { cat: "eva-paspas", suffix: "7 mm Darı Deseni Beyaz EVA Oto Paspas", specs: [["Malzeme", "EVA"], ["Kalınlık", "7 mm"], ["Desen", "Darı"], ["Renk", "Beyaz"]] },
  L: { cat: "elmas-desen-paspas", suffix: "Elmas Desen Oto Paspas", specs: [["Desen", "Elmas"]] },
  H: { cat: "el-dikisli-paspas", suffix: "El Dikişli Oto Paspas", specs: [["İşçilik", "El dikişli"]] },
  T: { cat: "tpe-paspas", suffix: "TPE Oto Paspas", specs: [["Malzeme", "TPE"]] },
};

const CATEGORIES = [
  { slug: "oto-paspas", name: "Oto Paspas", parent: null, sort: 0, description: "Araca özel kalıp, tam oturan oto paspasları." },
  { slug: "8d-havuzlu-paspas", name: "8D Havuzlu Paspas", parent: "oto-paspas", sort: 1, description: "Tam havuzlu yapı ile zemini kenarlara kadar kaplayan paspaslar." },
  { slug: "eva-paspas", name: "EVA Paspas", parent: "oto-paspas", sort: 2, description: "7 mm darı desenli EVA paspaslar." },
  { slug: "elmas-desen-paspas", name: "Elmas Desen Paspas", parent: "oto-paspas", sort: 3, description: null },
  { slug: "el-dikisli-paspas", name: "El Dikişli Paspas", parent: "oto-paspas", sort: 4, description: null },
  { slug: "tpe-paspas", name: "TPE Paspas", parent: "oto-paspas", sort: 5, description: null },
];

// eskiSlug | Marka | Model | Ek etiket | Yıl | Tip
const RAW = `
ford-tourneo-connect-2021-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Ford|Tourneo Connect||2021-|P
volkswagen-polo-2021-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Polo||2021-|P
volkswagen-t-roc-2021-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|T-Roc||2021-|P
renault-clio-4-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Clio||4|2018|P
volkswagen-jetta-2014-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Jetta||2014|P
ford-focus-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Ford|Focus||2018|P
tesla-model-y-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Tesla|Model Y||2022|P
kia-sportage-2018-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Kia|Sportage||2018-2020|P
nissan-qashqai-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Nissan|Qashqai||2018|P
opel-grandland-x-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Grandland X||2020|P
opel-crossland-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Crossland||2020|P
toyota-corolla-2021-2025-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Toyota|Corolla||2021-2025|P
peugeot-5008-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|5008||2023|P
peugeot-5008-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|5008||2018|P
citroën-c5-aircross-2020-yeni-nesil-5d-tam-havuzlu-pirinç-desen-oto-paspas|Citroën|C5 Aircross||2020|P5
audi-a3-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Audi|A3||2015|P
skoda-superb-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Skoda|Superb||2015|P
bmw-5-serisi-f10-2012-2014-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|BMW|5 Serisi|F10|2012-2014|P
volkswagen-caddy-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Caddy||2023|P
volkswagen-polo-2012-2018-yeni-nesil-8d-tam-havuzlu-diamond-siyah-eva-paspas|Volkswagen|Polo||2012-2018|DS
mercedes-benz-w205-e-serisi-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|E Serisi|W205||P
mercedes-benz-w205-c-serisi-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|C Serisi|W205||P
volkswagen-polo-2012-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Polo||2012-2018|P
fiat-doblo-2017-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Fiat|Doblo||2017|P
volkswagen-golf-8-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Golf|8|2020-|P
clio-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Clio||2018|P
all-new-tucson-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Hyundai|Tucson||2020|P
new-tucson-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Hyundai|Tucson||2015|P
jetta-2014-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Jetta||2014|P
new-focus-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Ford|Focus||2018|P
corolla-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas-1|Toyota|Corolla||2020|P
tesla-y-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Tesla|Model Y||2022|P
sportage-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Kia|Sportage||2022|P
sportage-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Kia|Sportage||2018|P
qashqai-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Nissan|Qashqai||2018|P
grandland-x-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Grandland X||2020|P
crossland-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Crossland||2020|P
chery-tiggo-8-pro-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Chery|Tiggo 8 Pro||2022|P
chery-tiggo-7-pro-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Chery|Tiggo 7 Pro||2022|P
5008-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|5008||2023|P
5008-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|5008||2018|P
3008-2021-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|3008||2021|P
3008-2016-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|3008||2016-2020|P
c5-aircross-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Citroën|C5 Aircross||2020|P
all-new-a3-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Audi|A3||2015|P
new-superb-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Skoda|Superb||2015|P
f10-2012-2014-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|BMW|5 Serisi|F10|2012-2014|P
caddy-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Caddy||2018-|P
polo-2012-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Polo||2012-2018|P
w213-new-e-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|E Serisi|W213|2020-|P
w205-new-c-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|C Serisi|W205|2020-|P
w205-new-c-2016-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|C Serisi|W205|2016-|P
jetta-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Jetta||2024|P
song-plus-2021-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|BYD|Song Plus||2021|P
benz-w213-2019-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|E Serisi|W213|2019|P
polo-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Polo||2020|P
clio-4-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Clio|4|2018|P
peugeot-208-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|208||2022-|P
focus-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Ford|Focus||2022-|P
grandland-2025-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Grandland||2025|P
t-roc-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|T-Roc||2020|P
corolla-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Toyota|Corolla||2018|P
omoda-5-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Omoda|5||2024|P
volkswagen-tiguan-2020-yeni-nesil-8d-tam-havuzlu-diamond-desen-oto-paspas|Volkswagen|Tiguan||2020|D
accent-2012-2019-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Hyundai|Accent||2012-2019|P
expert-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|Expert||2022|P
audi-a4-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Audi|A4||2022|P
peugeot-2008-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|2008||2023|P
peugeot-2008-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|2008||2018|P
peugeot-408-2025-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|408||2025|P
corolla-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Toyota|Corolla||2020|P
tepee-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|Partner Tepee||2015-|P
tourneo-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Ford|Tourneo||2020|P
honda-civic-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Honda|Civic||2018|P
citroen-c-elysee-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Citroën|C-Elysée||2024|P
amarok-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Amarok||2023|P
mokka-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Opel|Mokka||2020|P
logan-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Dacia|Logan||2023|P
caddy-new-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Caddy||2024|P
caddy-old-2014-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Caddy||2014|P
sportage-2025-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Kia|Sportage||2025|P
fluence-2010-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Fluence||2010|P
toog-t10x-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Togg|T10X||2024|P
fiorino-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Fiat|Fiorino||2020|P
egea-cross-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Fiat|Egea Cross||2020|P
fiat-egea-2020-2025-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Fiat|Egea||2020-2025|P
fiat-doblò-2017-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Fiat|Doblo||2017-2023|P
peugeot-rifter-2018-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Peugeot|Rifter||2018-2022|P
hyundai-i20-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Hyundai|i20||2018|P
transporter2016-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Transporter||2016|P
mercedes-benz-viano-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Mercedes-Benz|Viano||2015|P
volkswagen-passat-b7-2017-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Volkswagen|Passat|B7|2017|P
dacia-sandero-2022-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Dacia|Sandero||2022|P
renault-dokker-2015-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Dokker||2015|P
renault-duster-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Duster||2023|P
dacia-duster-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Dacia|Duster||2018|P
renault-clio-5-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Clio|5|2020|P
renault-megane-4-2018-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|Renault|Megane|4|2018|P
bmw-f30-2016-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas|BMW|3 Serisi|F30|2016|P
peugeot-rifter-2022-7mm-darı-deseni-beyaz-eva-oto-paspas-1|Peugeot|Rifter||2022|E
audi-a3-yeni-2015-elmas-desen-oto-paspas-1|Audi|A3||2015|L
audi-a3-yeni-2015-elmas-desen-oto-paspas|Audi|A3||2015|L
volkswagen-passat-b8-2020-el-dikişli-oto-paspas|Volkswagen|Passat|B8|2020|H
fiat-egea-2025-7mm-darı-deseni-beyaz-eva-oto-paspas-1|Fiat|Egea||2025|E
renault-kangoo-2013-tpe-oto-paspas|Renault|Kangoo||2013|T
chery-tiggo-8-2020-tpe-oto-paspas-1|Chery|Tiggo 8||2020|T
chery-tiggo-8-2020-tpe-oto-paspas|Chery|Tiggo 8||2020|T
fiat-egea-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Fiat|Egea||2025|E
renault-kangoo-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Renault|Kangoo||2025|E
peugeot-5008-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Peugeot|5008||2025|E
peugeot-3008-ev-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Peugeot|3008 EV||2025|E
volkswagen-transporter-2024-7mm-darı-deseni-beyaz-eva-oto-paspas|Volkswagen|Transporter||2024|E
ford-custom-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Ford|Custom||2025|E
renault-cupra-suv-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Renault|Cupra SUV||2025|E
togg-t10-f-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Togg|T10F||2025|E
peugeot-traveller-2022-7mm-darı-deseni-beyaz-eva-oto-paspas|Peugeot|Traveller||2022|E
opel-astra-2017-7mm-darı-deseni-beyaz-eva-oto-paspas|Opel|Astra||2017|E
chery-jaecoo-7-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Chery|Jaecoo 7||2025|E
volkswagen-tiguan-2020-7mm-darı-deseni-beyaz-eva-oto-paspas|Volkswagen|Tiguan||2020|E
volkswagen-caddy-2015-7mm-darı-deseni-beyaz-eva-oto-paspas|Volkswagen|Caddy||2015|E
volkswagen-caddy-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Volkswagen|Caddy||2025|E
ssangyong-torres-2020-7mm-darı-deseni-beyaz-eva-oto-paspas|SsangYong|Torres||2020|E
peugeot-2008-2023-7mm-darı-deseni-beyaz-eva-oto-paspas|Peugeot|2008||2023|E
fiat-fiorino-2020-7mm-darı-deseni-beyaz-eva-oto-paspas|Fiat|Fiorino||2020|E
renault-duster-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Renault|Duster||2025|E
dacia-duster-2023-7mm-darı-deseni-beyaz-eva-oto-paspas|Dacia|Duster||2023|E
dacia-duster-2018-7mm-darı-deseni-beyaz-eva-oto-paspas|Dacia|Duster||2018|E
toyota-corolla-cross-hybrid-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Toyota|Corolla Cross Hybrid||2025|E
toyota-corolla-2017-7mm-darı-deseni-beyaz-eva-oto-paspas|Toyota|Corolla||2017|E
toyota-corolla-ev-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Toyota|Corolla EV||2025|E
toyota-corolla-2020-7mm-darı-deseni-beyaz-eva-oto-paspas|Toyota|Corolla||2020|E
volkswagen-golf-7-2017-7mm-darı-deseni-beyaz-eva-oto-paspas|Volkswagen|Golf|7|2017|E
ford-tourneo-2025-7mm-darı-deseni-beyaz-eva-oto-paspas|Ford|Tourneo||2025|E
ford-tourneo-2020-7mm-darı-deseni-beyaz-eva-oto-paspas|Ford|Tourneo||2020|E
fiat-doblo-2018-7mm-darı-deseni-beyaz-eva-oto-paspas|Fiat|Doblo||2018|E
peugeot-rifter-2022-7mm-darı-deseni-beyaz-eva-oto-paspas|Peugeot|Rifter||2022|E
`;

const lines = RAW.trim().split("\n");
const rows = lines.map((l) => {
  // "Clio||4|2018" satırındaki gibi model içinde fazladan ayraç olmasına karşı düzelt
  const parts = l.split("|");
  if (parts.length === 7) parts.splice(3, 2, parts[4]);
  const [legacy, brand, model, label, years, type] = parts;
  if (!TYPES[type]) throw new Error("Bilinmeyen tip: " + l);
  let yearFrom = null, yearTo = null;
  if (years) {
    const m = years.match(/^(\d{4})(-(\d{4})?)?$/);
    if (!m) throw new Error("Yıl hatalı: " + l);
    yearFrom = +m[1];
    yearTo = m[2] ? (m[3] ? +m[3] : null) : +m[1];
  }
  return { legacy, brand, model, label, years, yearFrom, yearTo, type };
});

const merged = new Map();
for (const r of rows) {
  const key = [r.brand, r.model, r.label, r.years, r.type].join("|");
  if (merged.has(key)) merged.get(key).legacy.push(r.legacy);
  else merged.set(key, { ...r, legacy: [r.legacy] });
}

const q = (v) => (v === null || v === undefined || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const out = [];
out.push(`-- Otomatik üretildi: scripts/generate-seed.mjs — ${rows.length} Wix kaydı → ${merged.size} ürün`);
out.push("begin;");

for (const c of CATEGORIES) {
  out.push(`insert into public.categories (slug, name, description, sort, parent_id) values (${q(c.slug)}, ${q(c.name)}, ${q(c.description)}, ${c.sort}, ${c.parent ? `(select id from public.categories where slug = ${q(c.parent)})` : "null"}) on conflict (slug) do nothing;`);
}

const brands = [...new Set([...merged.values()].map((r) => r.brand))].sort((a, b) => a.localeCompare(b, "tr"));
for (const b of brands) out.push(`insert into public.vehicle_brands (slug, name) values (${q(slugify(b))}, ${q(b)}) on conflict (slug) do nothing;`);

const models = new Map();
for (const r of merged.values()) models.set(r.brand + "|" + r.model, r);
for (const r of models.values()) {
  out.push(`insert into public.vehicle_models (brand_id, slug, name) values ((select id from public.vehicle_brands where slug = ${q(slugify(r.brand))}), ${q(slugify(r.model))}, ${q(r.model)}) on conflict (brand_id, slug) do nothing;`);
}

const usedSlugs = new Set();
let sort = 0;
for (const r of merged.values()) {
  const t = TYPES[r.type];
  const vehicle = [r.brand, r.model, r.label].filter(Boolean).join(" ") + (r.years ? ` (${r.years})` : "");
  const name = `${vehicle} ${t.suffix}`;
  let slug = slugify(name);
  for (let i = 2; usedSlugs.has(slug); i++) slug = slugify(name) + "-" + i;
  usedSlugs.add(slug);
  const short = `${vehicle} için araca özel kalıp ${t.suffix}.`;
  const desc =
    "Araca özel olarak üretilmiş, tam kalıp yapısı sayesinde zemine birebir uyum sağlar. Kaymaz tabanı ile sabit durur, koku yapmaz ve su geçirmez.";
  const specs = JSON.stringify(t.specs.map(([label, value]) => ({ label, value })));
  const legacyArr = `array[${r.legacy.map((s) => q(s.normalize("NFC"))).join(", ")}]::text[]`;
  out.push(
    `insert into public.products (slug, legacy_slugs, name, short_description, description, category_id, price, specs, sort) values (${q(slug)}, ${legacyArr}, ${q(name)}, ${q(short)}, ${q(desc)}, (select id from public.categories where slug = ${q(t.cat)}), ${PRICE}, ${q(specs)}::jsonb, ${sort++}) on conflict (slug) do nothing;`
  );
  out.push(
    `insert into public.product_fitments (product_id, model_id, year_from, year_to) select p.id, m.id, ${r.yearFrom ?? "null"}, ${r.yearTo ?? "null"} from public.products p, public.vehicle_models m join public.vehicle_brands b on b.id = m.brand_id where p.slug = ${q(slug)} and b.slug = ${q(slugify(r.brand))} and m.slug = ${q(slugify(r.model))} on conflict do nothing;`
  );
}
out.push("commit;");
console.log(out.join("\n"));
console.error(`${rows.length} kayıt → ${merged.size} ürün, ${brands.length} marka, ${models.size} model`);

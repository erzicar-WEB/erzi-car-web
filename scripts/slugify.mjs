// Türkçe karakter dostu slug üretici (src/lib/slug.ts ile aynı mantık)
const MAP = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u", â: "a", î: "i", û: "u", ë: "e", é: "e", ò: "o" };
export function slugify(s) {
  return String(s)
    .normalize("NFC")
    .replace(/[çğıİöşüÇĞÖŞÜâîûëéò]/g, (c) => MAP[c] ?? c)
    .toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

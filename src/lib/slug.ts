const MAP: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u", â: "a", î: "i", û: "u" };

export function slugify(s: string) {
  return s
    .normalize("NFC")
    .replace(/[çğıİöşüÇĞÖŞÜâîû]/g, (c) => MAP[c] ?? c)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Veritabanındaki public.tr_normalize ile aynı: arama için küçük harf + Türkçe karakter sadeleştirme */
export function trNormalize(s: string) {
  const from = "İIıŞşĞğÜüÖöÇçÂâÎîÛûë";
  const to = "iiissgguuooccaaiiuue";
  let out = "";
  for (const ch of s) {
    const i = from.indexOf(ch);
    out += i >= 0 ? to[i] : ch;
  }
  return out.toLowerCase();
}

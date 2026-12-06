import { tr } from "./tr";

export const locales = ["tr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "tr";

const dictionaries = { tr };

export function getDict(locale: Locale = defaultLocale) {
  return dictionaries[locale] ?? tr;
}

export const t = getDict();

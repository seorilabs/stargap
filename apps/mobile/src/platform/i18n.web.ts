import {
  SUPPORTED_LOCALES,
  type SupportedLocale,
  type TranslationCatalog,
} from "@seorilabs/product-core";

export function detectDeviceLocale(): SupportedLocale {
  const raw =
    typeof navigator !== "undefined" && navigator.language
      ? navigator.language
      : "en";
  if ((SUPPORTED_LOCALES as readonly string[]).includes(raw)) {
    return raw as SupportedLocale;
  }
  const lower = raw.toLowerCase();
  if (lower.startsWith("zh-tw") || lower.startsWith("zh-hk") || lower.startsWith("zh-hant")) {
    return "zh-Hant";
  }
  if (lower.startsWith("zh")) return "zh-Hans";
  if (lower.startsWith("pt")) return "pt-BR";
  const prefix = lower.split("-")[0] ?? "en";
  if ((SUPPORTED_LOCALES as readonly string[]).includes(prefix)) {
    return prefix as SupportedLocale;
  }
  return "en";
}

export function createAppTranslator(
  catalog: TranslationCatalog,
  locale: SupportedLocale,
) {
  const primary = catalog[locale] ?? catalog.en;
  const fallback = catalog.en;
  return (key: string, params?: Record<string, string | number>): string => {
    let text = primary[key] ?? fallback[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), String(v));
      }
    }
    return text;
  };
}

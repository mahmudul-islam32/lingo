import type { LanguageCode } from "@/contracts";

/**
 * English name of a language ("German" for `de`, the UI is English), or `null` when the
 * runtime can't name it (no `Intl.DisplayNames`, or an unknown code).
 */
export function readableLanguageName(code: LanguageCode): string | null {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" }).of(code);
    return name && name.toLowerCase() !== code.toLowerCase() ? name : null;
  } catch {
    return null;
  }
}

/** "German" for `de`; falls back to the code (labels where a code is still useful). */
export function languageName(code: LanguageCode): string {
  return readableLanguageName(code) ?? code;
}

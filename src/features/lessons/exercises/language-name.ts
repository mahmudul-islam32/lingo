import type { LanguageCode } from "@/contracts";

/** "German" for `de` (UI is English); falls back to the code. */
export function languageName(code: LanguageCode): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

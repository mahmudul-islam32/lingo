// @vitest-environment node
/**
 * FIX-022 AC 5: type-scale guard. Every font size in the app comes from the type-scale tokens
 * (`text-display`, `text-title`, `text-heading`, `text-body-lg`, `text-body`, `text-label`,
 * `text-caption`, …), never from an arbitrary Tailwind size such as `text-[1.0625rem]`.
 *
 * It reads every non-test `src/**\/*.{ts,tsx}` file as text, so it also catches sizes inside
 * `cn()` calls and string constants, which a JSX-attribute lint rule would miss. Arbitrary
 * colours (`text-[#…]`, `text-[var(…)]`) are not sizes and are not matched.
 *
 * Need a new size? Add a token to `tokens.css` / `tokens.ts` (designer), then use it.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** An arbitrary size: `text-[` followed by a digit or a dot (e.g. `text-[17px]`, `text-[.9rem]`). */
const ARBITRARY_SIZE = /text-\[[0-9.]/;

/**
 * Explicit exceptions, as `path/from/src.tsx:line` with a comment saying why. Keep it empty:
 * FIX-022 removed every arbitrary size, and new ones should become tokens instead.
 */
const ALLOW_LIST: ReadonlySet<string> = new Set<string>([
  // (none)
]);

const SRC = join(__dirname, "..", "..", "..");

function isTestFile(path: string): boolean {
  return path.split(sep).includes("__tests__") || /\.(test|spec)\.tsx?$/.test(path);
}

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === "node_modules" || name.startsWith(".")) continue;
      files.push(...sourceFiles(path));
    } else if (/\.tsx?$/.test(name) && !name.endsWith(".d.ts") && !isTestFile(path)) {
      files.push(path);
    }
  }
  return files;
}

/** `src/…:line  text` for every arbitrary size that isn't on the allow-list. */
function findArbitrarySizes(): string[] {
  const hits: string[] = [];
  for (const file of sourceFiles(SRC)) {
    const rel = relative(SRC, file).split(sep).join("/");
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, index) => {
        const where = `${rel}:${index + 1}`;
        if (ARBITRARY_SIZE.test(line) && !ALLOW_LIST.has(where)) {
          hits.push(`src/${where}  ${line.trim()}`);
        }
      });
  }
  return hits;
}

describe("type-scale guard (FIX-022)", () => {
  it("matches arbitrary sizes and ignores arbitrary colours and tokens", () => {
    for (const size of ["text-[1.0625rem]", "text-[17px]", "text-[.9rem]", "md:text-[2rem]"]) {
      expect(size).toMatch(ARBITRARY_SIZE);
    }
    for (const other of [
      "text-[#1b1d2a]",
      "text-[var(--color-fg)]",
      "text-body-lg",
      "text-title",
    ]) {
      expect(other).not.toMatch(ARBITRARY_SIZE);
    }
  });

  it("scans the app's source files", () => {
    const files = sourceFiles(SRC).map((f) => relative(SRC, f).split(sep).join("/"));
    expect(files).toContain("components/ui/PageHeader.tsx");
    expect(files.some((f) => f.includes("__tests__"))).toBe(false);
  });

  it("finds no arbitrary font size in src (use a type-scale token)", () => {
    expect(findArbitrarySizes()).toEqual([]);
  });
});

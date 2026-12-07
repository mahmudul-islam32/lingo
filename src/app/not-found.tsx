import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";
import { Main } from "./_shell/Main";
import { WordmarkHeader } from "./_shell/WordmarkHeader";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Custom 404 (criterion 10; DES-005): wordmark header linking to Learn and a top-aligned
 * idle `EmptyState` whose title is the page `h1`. Outside the `(tabs)` group, so no bottom
 * navigation.
 */
export default function NotFound() {
  return (
    <Main className="pt-0 pb-6">
      <WordmarkHeader href="/" />
      <EmptyState
        headingLevel={1}
        pose="idle"
        title="We couldn't find that page"
        body="The link may be old, or the page has moved."
        action={{ label: "Back to Learn", href: "/" }}
      />
    </Main>
  );
}

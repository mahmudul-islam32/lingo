import Link from "next/link";
import { APP_NAME } from "./app-name";

const WORDMARK = "text-heading text-primary-fg";

/**
 * Minimal header row for pages without a `PageHeader` or bottom nav (DES-005): the
 * "Polyglow" wordmark, plain text (offline, where "/" may not be cached) or a link to Learn
 * (404). Not a heading: the page `h1` is the `EmptyState` title.
 */
export function WordmarkHeader({ href }: { href?: string }) {
  return (
    <header className="flex min-h-14 items-center">
      {href ? (
        <Link
          href={href}
          className={`${WORDMARK} -mx-1 inline-flex min-h-11 items-center rounded-chip px-1 focus-visible:focus-ring`}
        >
          {APP_NAME}
        </Link>
      ) : (
        <span className={WORDMARK}>{APP_NAME}</span>
      )}
    </header>
  );
}

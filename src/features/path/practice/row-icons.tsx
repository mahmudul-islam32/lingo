/** Decorative 22 px icons for the Practice list rows (DES-005); `currentColor` only. */
function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Circular arrow: the Review row. */
export function RefreshIcon() {
  return (
    <Icon>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </Icon>
  );
}

/** Closed book: the "Life in Germany" topics row. */
export function BookIcon() {
  return (
    <Icon>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
    </Icon>
  );
}

/** 40 px leading tile of a Practice list row (`primary-tint`, `primary` icon). */
export function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex size-10 items-center justify-center rounded-chip bg-primary-tint text-primary">
      {children}
    </span>
  );
}

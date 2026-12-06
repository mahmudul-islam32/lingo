import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sessionStore } from "@/features/auth";
import { guestProfileStore } from "@/features/profile";
import type { SyncStatusView } from "@/lib/sync";
import { AccountCard } from "../AccountCard";
import { offlineText, syncLine } from "../account-card-state";

let sync: SyncStatusView;
const syncNow = vi.fn(async () => {});
vi.mock("@/lib/sync", async (orig) => ({
  ...(await orig<typeof import("@/lib/sync")>()),
  useSyncStatus: () => sync,
}));

const USER = "7f3c2a9e-1b4d-4c6e-8f0a-2d5b7e9c1a3f";
const base: SyncStatusView = {
  status: "idle",
  pendingCount: 0,
  pendingTotal: 0,
  rejected: 0,
  lastPushAt: "2026-11-28T10:00:00.000Z",
  paused: null,
  metaLoaded: true,
  syncNow,
};

function account(email: string | null = "me@example.com") {
  guestProfileStore.setState({ identity: { kind: "account", userId: USER } });
  sessionStore.setState({
    ready: true,
    status: "signed-in",
    user: { id: USER, email },
  });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  sync = { ...base };
  syncNow.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  guestProfileStore.setState({ identity: null });
  sessionStore.setState({ ready: false, status: "signed-out", user: null });
});

describe("Profile account card (PLT-016)", () => {
  it("criterion 1: nothing with accounts disabled", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    account();
    const { container } = render(<AccountCard />);
    expect(container).toBeEmptyDOMElement();
  });

  it("loading: a one-line skeleton until the session and queue are read", () => {
    guestProfileStore.setState({ identity: { kind: "guest", guestId: USER } });
    render(<AccountCard />);
    expect(screen.getByTestId("account-card")).not.toHaveTextContent(/./);
  });

  it("criterion 2 (DES-007): a guest gets one Save your progress row to sign-up and a separate Log in link", () => {
    guestProfileStore.setState({ identity: { kind: "guest", guestId: USER } });
    sessionStore.setState({ ready: true, status: "signed-out", user: null });
    render(<AccountCard />);
    const save = screen.getByRole("link", { name: "Save your progress Create an account" });
    expect(save).toHaveAttribute("href", "/sign-up");
    const logIn = screen.getByRole("link", { name: "Log in" });
    expect(logIn).toHaveAttribute("href", "/log-in");
    // Two actions never share one row.
    expect(save).not.toContainElement(logIn);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("criteria 3 and 5: signed in as the email (long ones shortened, full name kept)", () => {
    const long = "lea.marie.schneider-hoffmann.2026@verylongcompanyname.example.com";
    account(long);
    render(<AccountCard />);
    const line = screen.getByTestId("signed-in-as");
    expect(line).toHaveTextContent(`Signed in as`);
    expect(line).toHaveTextContent(long);
    expect(line.querySelector("[aria-hidden]")!.textContent!.length).toBeLessThanOrEqual(28);
    expect(screen.getByTestId("sync-line")).toHaveTextContent("All progress saved");
    expect(screen.getByTestId("sync-line")).toHaveAttribute("data-state", "saved");
  });

  it("criterion 3: Saving…, offline with the count, paused with Try now, expired with Log in", async () => {
    account();
    const { rerender } = render(<AccountCard />);
    sync = { ...base, status: "syncing", pendingTotal: 2, pendingCount: 2 };
    rerender(<AccountCard />);
    expect(screen.getByTestId("sync-line")).toHaveTextContent("Saving…");

    sync = { ...base, status: "offline", pendingTotal: 1, pendingCount: 1 };
    rerender(<AccountCard />);
    expect(screen.getByTestId("sync-line")).toHaveTextContent(
      "You're offline. 1 result will sync when you're back online.",
    );

    sync = { ...base, status: "error", pendingTotal: 1, pendingCount: 1 };
    rerender(<AccountCard />);
    expect(screen.getByTestId("sync-line")).toHaveTextContent("Sync paused. We'll try again soon.");
    await userEvent.setup().click(screen.getByRole("button", { name: "Try now" }));
    expect(syncNow).toHaveBeenCalledTimes(1);

    act(() => sessionStore.setState({ status: "expired" }));
    expect(screen.getByTestId("sync-line")).toHaveTextContent("Log in again to keep syncing.");
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/log-in?next=%2Fprofile",
    );
  });

  it("criterion 4: one polite live region; a routine round with an empty queue changes nothing", () => {
    account();
    const { rerender } = render(<AccountCard />);
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    const before = region.textContent;
    sync = { ...base, status: "syncing" };
    rerender(<AccountCard />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe(before);
  });

  it("FIX-017: offline lines never say 0 results", () => {
    const offline = { ...base, status: "offline" as const };
    expect(syncLine("signed-in", { ...offline, pendingCount: 1, pendingTotal: 1 }).text).toBe(
      "You're offline. 1 result will sync when you're back online.",
    );
    expect(syncLine("signed-in", { ...offline, pendingCount: 2, pendingTotal: 3 }).text).toBe(
      "You're offline. 2 results will sync when you're back online.",
    );
    const settingsOnly = syncLine("signed-in", { ...offline, pendingCount: 0, pendingTotal: 1 });
    expect(settingsOnly).toEqual({
      kind: "offline",
      text: "You're offline. Your changes will sync when you're back online.",
    });
    expect(settingsOnly.text).not.toMatch(/0 result/);
    expect(syncLine("signed-in", { ...offline, pendingCount: 0, pendingTotal: 0 }).text).toBe(
      "All progress saved",
    );
  });

  it("FIX-017 / PLT-016 AC 4: the offline text stays the same while the state does", () => {
    account();
    sync = { ...base, status: "offline", pendingCount: 0, pendingTotal: 1 };
    const { rerender } = render(<AccountCard />);
    const region = screen.getByRole("status");
    const text = region.textContent;
    sync = { ...base, status: "offline", pendingCount: 0, pendingTotal: 2 };
    rerender(<AccountCard />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe(text);
    expect(text).toContain("Your changes will sync");
  });

  it("sync line rules", () => {
    expect(offlineText(3)).toBe("You're offline. 3 results will sync when you're back online.");
    expect(syncLine("signed-in", { ...base, status: "offline" }).text).toBe("All progress saved");
    expect(
      syncLine("signed-in", { ...base, paused: "session-expired", status: "error" }).kind,
    ).toBe("expired");
  });
});

import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guestProfileStore } from "@/features/profile";
import { sessionStore } from "@/features/auth";
import { AccountRows, unsyncedWarning } from "../AccountRows";

const prepareLogOut = vi.fn();
const logOut = vi.fn(async () => {});
vi.mock("@/features/auth", async (orig) => ({
  ...(await orig<typeof import("@/features/auth")>()),
  prepareLogOut: (...args: unknown[]) => prepareLogOut(...args),
  logOut: () => logOut(),
}));

const USER = "7f3c2a9e-1b4d-4c6e-8f0a-2d5b7e9c1a3f";
const LONG = "lea.marie.schneider-hoffmann.2026@verylongcompanyname.example.com";

function asAccount(email = "me@example.com") {
  guestProfileStore.setState({ identity: { kind: "account", userId: USER } });
  sessionStore.setState({ ready: true, status: "signed-in", user: { id: USER, email } });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  prepareLogOut.mockReset();
  logOut.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  guestProfileStore.setState({ identity: null });
  sessionStore.setState({ status: "signed-out", user: null });
});

describe("Account rows (PLT-017)", () => {
  it("criterion 1: a guest or a build without accounts shows neither row", () => {
    guestProfileStore.setState({ identity: { kind: "guest", guestId: USER } });
    const { container, rerender } = render(<AccountRows />);
    expect(container).toBeEmptyDOMElement();
    asAccount();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    rerender(<AccountRows />);
    expect(container).toBeEmptyDOMElement();
  });

  it("criterion 1: signed in, the Account group has Email (read-only) and Log out", () => {
    asAccount(LONG);
    render(<AccountRows />);
    expect(screen.getByRole("heading", { name: "Account" })).toBeVisible();
    const email = screen.getByTestId("account-email");
    expect(email).toHaveTextContent(LONG);
    expect(email.querySelector("[aria-hidden]")!.textContent!.length).toBeLessThanOrEqual(28);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Log out" })).toBeVisible();
  });

  it("criteria 2–3: syncs first, then a calm confirmation; Log out logs out", async () => {
    asAccount();
    let finish!: (v: unknown) => void;
    prepareLogOut.mockReturnValue(new Promise((r) => (finish = r)));
    render(<AccountRows />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(screen.getByRole("button", { name: "Saving your progress…" })).toBeVisible();
    await act(async () => finish({ results: 0, total: 0 }));
    const dialog = screen.getByRole("dialog", { name: "Log out on this device?" });
    expect(dialog).toHaveAccessibleDescription(
      "Your progress is saved to your account. This device will start fresh.",
    );
    await user.click(within(dialog).getByRole("button", { name: "Log out" }));
    await waitFor(() => expect(logOut).toHaveBeenCalledTimes(1));
  });

  it("criteria 4 and 10: unsaved results → alertdialog, Stay logged in focused, Esc stays", async () => {
    asAccount();
    prepareLogOut.mockResolvedValue({ results: 1, total: 1 });
    render(<AccountRows />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Log out" }));
    const alert = await screen.findByRole("alertdialog", { name: "Log out on this device?" });
    expect(alert).toHaveAccessibleDescription(
      "1 result hasn't been saved to your account yet. If you log out now, it'll be lost.",
    );
    expect(screen.getByRole("button", { name: "Stay logged in" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(logOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Log out" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Log out" }));
    await user.click(await screen.findByRole("button", { name: "Log out anyway" }));
    await waitFor(() => expect(logOut).toHaveBeenCalledTimes(1));
  });

  it("warning copy", () => {
    expect(unsyncedWarning({ results: 3, total: 4 })).toBe(
      "3 results haven't been saved to your account yet. If you log out now, they'll be lost.",
    );
    expect(unsyncedWarning({ results: 0, total: 1 })).toBe(
      "Some changes haven't been saved to your account yet. If you log out now, they'll be lost.",
    );
    // FIX-017 AC 4: one result is "it".
    expect(unsyncedWarning({ results: 1, total: 1 })).toBe(
      "1 result hasn't been saved to your account yet. If you log out now, it'll be lost.",
    );
    expect(unsyncedWarning({ results: 2, total: 2 })).toBe(
      "2 results haven't been saved to your account yet. If you log out now, they'll be lost.",
    );
  });
});

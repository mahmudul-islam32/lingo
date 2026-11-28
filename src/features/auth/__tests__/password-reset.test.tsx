import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetLocalSession } from "@/lib/offline";
import { createFakeAuthClient, fakeSession } from "@/lib/supabase/testing";
import { resetAccountSwitchForTests } from "../account-switch";
import { AuthCallbackScreen } from "../components/AuthCallbackScreen";
import { NewPasswordScreen } from "../components/NewPasswordScreen";
import { ResetPasswordScreen } from "../components/ResetPasswordScreen";
import { sessionStore } from "../session-store";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace, prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/",
}));

let onLine: ReturnType<typeof vi.spyOn>;
let fake: ReturnType<typeof createFakeAuthClient>;
beforeEach(() => {
  replace.mockReset();
  fake = createFakeAuthClient();
  onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  resetAccountSwitchForTests();
  resetLocalSession();
  sessionStore.setState({ ready: true, status: "signed-out", user: null });
});
afterEach(() => vi.restoreAllMocks());

const SENT = "If there's an account for me@example.com, we've sent a link to reset your password.";

describe("/reset-password (PLT-012 criteria 2 and 6)", () => {
  it("sends the link to the recovery callback and always shows the same message", async () => {
    fake.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    render(<ResetPasswordScreen load={fake.load} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Email"), " me@example.com ");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("heading", { name: SENT })).toHaveFocus();
    expect(fake.auth.resetPasswordForEmail).toHaveBeenCalledWith("me@example.com", {
      redirectTo: "http://localhost:3000/auth/callback?type=recovery",
    });
  });

  it("an unknown email or another error looks exactly the same", async () => {
    fake.auth.resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { code: "user_not_found", status: 400 },
    });
    render(<ResetPasswordScreen load={fake.load} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Email"), "me@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("heading", { name: SENT })).toBeVisible();
  });

  it("a rate limit has its own message; Sending… while it runs", async () => {
    let answer!: (v: unknown) => void;
    fake.auth.resetPasswordForEmail.mockReturnValue(new Promise((r) => (answer = r)));
    render(<ResetPasswordScreen load={fake.load} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Email"), "me@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    await act(async () =>
      answer({ data: null, error: { code: "over_email_send_rate_limit", status: 429 } }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Too many attempts. Please wait a minute and try again.",
    );
  });

  it("checks the email and is disabled offline", async () => {
    render(<ResetPasswordScreen load={fake.load} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email address.",
    );
    expect(fake.auth.resetPasswordForEmail).not.toHaveBeenCalled();
    act(() => {
      onLine.mockReturnValue(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(
      screen.getByText("You're offline. Connect to the internet to sign up or log in."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeDisabled();
  });
});

describe("recovery callback (PLT-012 criteria 3 and 5)", () => {
  it("exchanges the code and opens /reset-password/new", async () => {
    window.history.replaceState({}, "", "/auth/callback?type=recovery&code=abc");
    fake.auth.exchangeCodeForSession.mockResolvedValue({
      data: { session: fakeSession() },
      error: null,
    });
    render(<AuthCallbackScreen load={fake.load} />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/reset-password/new"));
    expect(sessionStore.getState().status).toBe("signed-in");
  });

  it("an expired or used link offers Request a new link", async () => {
    window.history.replaceState({}, "", "/auth/callback?type=recovery&code=used");
    fake.auth.exchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: { code: "otp_expired", status: 403 },
    });
    render(<AuthCallbackScreen load={fake.load} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This link has expired. Request a new one.",
    );
    expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
      "href",
      "/reset-password",
    );
  });
});

describe("/reset-password/new (PLT-012 criteria 3, 4, 6, 8)", () => {
  function recoverySession() {
    sessionStore.setState({ ready: true, status: "signed-in", user: { id: "u", email: null } });
  }

  it("has two new-password fields; mismatch and short passwords are caught", async () => {
    recoverySession();
    render(<NewPasswordScreen load={fake.load} />);
    const next = screen.getByLabelText("New password");
    const confirm = screen.getByLabelText("Confirm password");
    expect(next).toHaveAttribute("autocomplete", "new-password");
    expect(confirm).toHaveAttribute("autocomplete", "new-password");
    const user = userEvent.setup();
    await user.type(next, "short");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(next).toHaveFocus();
    expect(screen.getAllByText("Use at least 8 characters.")).toHaveLength(2);
    await user.clear(next);
    await user.type(next, "correct-horse");
    await user.type(confirm, "correct-house");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(confirm).toHaveFocus();
    expect(confirm).toHaveAccessibleDescription("The passwords don't match.");
    expect(fake.auth.updateUser).not.toHaveBeenCalled();
  });

  it("saves, signs in, shows the message and goes to Learn", async () => {
    recoverySession();
    fake.auth.updateUser.mockResolvedValue({ data: { user: {} }, error: null });
    fake.auth.getSession.mockResolvedValue({ data: { session: fakeSession() }, error: null });
    const onChanged = vi.fn();
    render(<NewPasswordScreen load={fake.load} onChanged={onChanged} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("New password"), "correct-horse");
    await user.type(screen.getByLabelText("Confirm password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ password: "correct-horse" });
    expect(onChanged).toHaveBeenCalledWith("Your password has been changed.");
  });

  it("without a recovery session it shows the expired copy", () => {
    render(<NewPasswordScreen load={fake.load} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This link has expired. Request a new one.",
    );
    expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
      "href",
      "/reset-password",
    );
  });

  it("the same password as before has kind copy; offline disables Save", async () => {
    recoverySession();
    fake.auth.updateUser.mockResolvedValue({
      data: null,
      error: { code: "same_password", status: 422 },
    });
    render(<NewPasswordScreen load={fake.load} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("New password"), "correct-horse");
    await user.type(screen.getByLabelText("Confirm password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Use a different password from your old one.",
    );
    act(() => {
      onLine.mockReturnValue(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByRole("button", { name: "Save new password" })).toBeDisabled();
  });
});

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeAuthClient } from "@/lib/supabase/testing";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/fields";
import { LogInScreen } from "../components/LogInScreen";
import { SignUpScreen } from "../components/SignUpScreen";
import { recordInAppPath, resetInAppHistory } from "../in-app-history";
import { AUTH_COPY } from "../messages";
import { sessionStore } from "../session-store";

const router = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/log-in",
}));

let fake: ReturnType<typeof createFakeAuthClient>;

beforeEach(() => {
  for (const fn of Object.values(router)) fn.mockReset();
  resetInAppHistory();
  fake = createFakeAuthClient();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  sessionStore.setState({ ready: true, status: "signed-out", user: null });
  window.history.replaceState({}, "", "/log-in");
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** `a` comes before `b` in the document. */
function expectBefore(a: Element, b: Element) {
  expect(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

describe("auth header with Close (DES-006, CON-006 5.1–5.2)", () => {
  it("renders the title as the page's only h1 and a 44 px Close button after it", () => {
    render(<AuthLayout title="Welcome back">content</AuthLayout>);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Welcome back");
    expect(h1s[0]).toHaveClass("text-title");
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).toHaveClass("size-11");
    expectBefore(h1s[0]!, close);
  });

  it("Close goes back when the page was reached from another in-app page", async () => {
    recordInAppPath("/profile");
    recordInAppPath("/log-in");
    render(<AuthLayout title="Welcome back">content</AuthLayout>);
    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("Close goes to Learn when there is no previous in-app page (e.g. an email link)", async () => {
    recordInAppPath("/reset-password/new");
    render(<AuthLayout title="Set a new password">content</AuthLayout>);
    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("a repeat of the same path is not a previous page", async () => {
    recordInAppPath("/log-in");
    recordInAppPath("/log-in");
    render(<AuthLayout title="Welcome back">content</AuthLayout>);
    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));
    expect(router.replace).toHaveBeenCalledWith("/");
  });
});

describe("eye button in the password field (CON-006 5.4–5.5, PD-101 #3)", () => {
  it("keeps one name, flips aria-pressed and controls the input", async () => {
    render(
      <PasswordField
        name="password"
        autoComplete="current-password"
        value=""
        onChange={() => {}}
      />,
    );
    const input = screen.getByLabelText("Password");
    const eye = screen.getByRole("button", { name: "Show password" });
    expect(eye).toHaveAttribute("aria-controls", input.id);
    expect(eye).toHaveAttribute("aria-pressed", "false");
    expect(eye).toHaveClass("size-11", "absolute");
    // Room for the button inside the field.
    expect(input).toHaveClass("pr-13");
    await userEvent.setup().click(eye);
    expect(screen.getByRole("button", { name: "Show password" })).toBe(eye);
    expect(eye).toHaveAttribute("aria-pressed", "true");
    expect(input).toHaveAttribute("type", "text");
    // No separate checkbox-style toggle any more.
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("the confirm field's eye is named 'Show password confirmation'", () => {
    expect(AUTH_COPY.showConfirmPassword).toBe("Show password confirmation");
    render(
      <PasswordField
        name="confirm-password"
        label={AUTH_COPY.confirmPassword}
        autoComplete="new-password"
        value=""
        onChange={() => {}}
        toggleLabel={AUTH_COPY.showConfirmPassword}
      />,
    );
    expect(screen.getByRole("button", { name: "Show password confirmation" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("is disabled with the field", () => {
    render(
      <PasswordField
        name="password"
        autoComplete="current-password"
        value=""
        onChange={() => {}}
        disabled
      />,
    );
    expect(screen.getByRole("button", { name: "Show password" })).toBeDisabled();
  });
});

describe("log in and sign up layout (DES-006)", () => {
  it("log in: 'Forgot password?' right-aligned directly under the password field", async () => {
    render(<LogInScreen load={fake.load} />);
    await act(async () => {});
    const password = screen.getByLabelText(AUTH_COPY.password);
    const forgot = screen.getByRole("link", { name: "Forgot password?" });
    const submit = screen.getByRole("button", { name: "Log in" });
    expect(forgot).toHaveClass("self-end");
    // Same group as the password field, between it and the button.
    expect(forgot.parentElement).toContainElement(password);
    expectBefore(password, forgot);
    expectBefore(forgot, submit);
    // 24 px above the button: 16 px gap + mt-2.
    expect(submit).toHaveClass("mt-2");
    // The secondary line follows the form.
    expectBefore(submit, screen.getByText(AUTH_COPY.noAccount));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("sign up: Close, one h1, eye button, no 'Forgot password?'", async () => {
    render(<SignUpScreen load={fake.load} />);
    await act(async () => {});
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Forgot password?" })).not.toBeInTheDocument();
  });
});

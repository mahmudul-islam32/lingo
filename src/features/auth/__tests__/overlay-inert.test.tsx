import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accountSwitchStore, resetAccountSwitchForTests } from "../account-switch";
import { AccountSwitchOverlay } from "../components/AccountSwitchOverlay";
import { AccountSwitchResult } from "../components/AccountSwitchResult";

async function seriousViolations(context: Element) {
  const results = await axe.run(context, { rules: { "color-contrast": { enabled: false } } });
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => v.id);
}

function App() {
  return (
    <>
      <AccountSwitchOverlay />
      <main>
        <h1>Learn</h1>
        <button type="button">Lesson 1</button>
      </main>
    </>
  );
}

afterEach(() => resetAccountSwitchForTests());

describe("Saving overlay is the only reachable thing (FIX-018)", () => {
  it("AC 1 and 3: while saving, Tab never reaches the control beside it; after idle it does", async () => {
    render(<App />);
    const user = userEvent.setup();
    const link = screen.getByRole("button", { name: "Lesson 1" });
    act(() => accountSwitchStore.setState({ phase: "saving" }));
    const overlay = screen.getByTestId("saving-progress");
    expect(overlay).toHaveFocus();
    expect(link.closest("[inert]")).not.toBeNull();
    await user.tab();
    expect(link).not.toHaveFocus();
    await user.tab({ shift: true });
    expect(link).not.toHaveFocus();
    expect(overlay).toHaveFocus();

    act(() => accountSwitchStore.setState({ phase: "idle" }));
    expect(screen.queryByTestId("saving-progress")).toBeNull();
    expect(document.querySelector("[inert]")).toBeNull();
    // AC 2: focus goes to the page's main heading.
    expect(screen.getByRole("heading", { level: 1, name: "Learn" })).toHaveFocus();
    await user.tab();
    expect(link).toHaveFocus();
  });

  it("AC 1: loading inerts the app as well; an element inert before stays inert", () => {
    const already = document.createElement("div");
    already.inert = true;
    already.setAttribute("inert", "");
    document.body.append(already);
    render(<App />);
    act(() => accountSwitchStore.setState({ phase: "loading" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading your progress…");
    act(() => accountSwitchStore.setState({ phase: "failed" }));
    expect(already).toHaveAttribute("inert");
    already.remove();
  });

  it("AC 4: no serious or critical axe violations in the saving and loading overlays", async () => {
    render(<App />);
    for (const phase of ["saving", "loading"] as const) {
      act(() => accountSwitchStore.setState({ phase }));
      expect(await seriousViolations(document.body)).toEqual([]);
    }
  });

  it("AC 4: no serious or critical axe violations in the failure state", async () => {
    const { container } = render(
      <main>
        <AccountSwitchResult
          outcome={{ kind: "failed", reason: "network" }}
          next="/"
          onRetry={vi.fn()}
        />
      </main>,
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(await seriousViolations(container)).toEqual([]);
  });

  it("AC 5: idle (and so accounts disabled) renders nothing and inerts nothing", () => {
    render(<App />);
    expect(screen.queryByTestId("saving-progress")).toBeNull();
    expect(document.querySelector("[inert]")).toBeNull();
  });
});

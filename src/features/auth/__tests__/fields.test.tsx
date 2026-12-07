import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PasswordField, TextField } from "../components/fields";

/**
 * DES-006 (auth part): both auth inputs are the shared `TextField`, so they share the
 * 3:1 `border-input` outline (WCAG 1.4.11) and the invalid style.
 */
describe("auth fields use the shared TextField (DES-006)", () => {
  it("email and password inputs have the same 3:1 outline and 48 px height", () => {
    render(
      <>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value=""
          onChange={() => {}}
        />
        <PasswordField
          name="password"
          autoComplete="current-password"
          value=""
          onChange={() => {}}
        />
      </>,
    );
    const email = screen.getByLabelText("Email");
    const password = screen.getByLabelText("Password");
    for (const input of [email, password]) {
      expect(input.className).toContain("border-border-input");
      expect(input.className).toContain("min-h-12");
      expect(input.className).not.toMatch(/(^|\s)border-border(\s|$)/);
    }
    expect(email).toHaveAttribute("autocomplete", "email");
    expect(password).toHaveAttribute("autocomplete", "current-password");
    expect(password).toHaveAttribute("type", "password");
  });

  it("links hint and error with aria-describedby and marks the input invalid", () => {
    render(
      <PasswordField
        name="password"
        autoComplete="new-password"
        value="abc"
        onChange={() => {}}
        hint="At least 8 characters"
        error="Too short"
      />,
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/At least 8 characters.*Too short/);
    expect(input.className).toContain("border-danger-border-strong");
  });

  it("calls onChange with the value and the toggle shows the password", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <PasswordField name="password" autoComplete="new-password" value="" onChange={onChange} />,
    );
    const input = screen.getByLabelText("Password");
    await user.type(input, "x");
    expect(onChange).toHaveBeenCalledWith("x");
    const toggle = screen.getByRole("button", { name: "Show password" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(input).toHaveAttribute("type", "text");
  });
});

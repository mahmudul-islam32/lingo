import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TextField } from "@/components/ui";

describe("<TextField /> (DES-002)", () => {
  it("labels the input with the visible label", () => {
    render(<TextField label="Email" type="email" name="email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("name", "email");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("links the hint with aria-describedby", () => {
    render(<TextField label="Display name" hint="Shown on the leaderboard" />);
    const input = screen.getByRole("textbox", { name: "Display name" });
    expect(input).toHaveAccessibleDescription("Shown on the leaderboard");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("marks an error with aria-invalid and describes it after the hint", () => {
    render(
      <TextField label="Email" hint="We never share it" error="Enter a valid email address" />,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("We never share it Enter a valid email address");
    const ids = input.getAttribute("aria-describedby")!.split(" ");
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[1]!)).toHaveTextContent("Enter a valid email address");
  });

  it("shows the error with an icon, not colour alone", () => {
    render(<TextField label="Email" error="Required" />);
    const error = screen.getByText("Required").parentElement!;
    expect(error.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(error).toHaveClass("text-danger-fg");
  });

  it("uses the >= 3:1 outline tokens and the error outline without the indigo ring", () => {
    const { rerender } = render(<TextField label="Email" />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveClass("border-2", "border-border-input", "focus-visible:border-primary");
    expect(input).toHaveClass("min-h-12", "text-body-lg");
    rerender(<TextField label="Email" error="Required" />);
    expect(input).toHaveClass("border-danger-border-strong", "focus-visible:ring-danger-soft");
    expect(input).not.toHaveClass("border-border-input");
    expect(input).not.toHaveClass("focus-visible:ring-primary-ring");
  });

  it("keeps a caller's aria-describedby and id", () => {
    render(
      <>
        <p id="extra">Extra help</p>
        <TextField id="mail" label="Email" aria-describedby="extra" error="Required" />
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("id", "mail");
    expect(input).toHaveAttribute("aria-describedby", "extra mail-error");
    expect(input).toHaveAccessibleDescription("Extra help Required");
  });

  it("passes input props, ref and change events through", async () => {
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState("");
      return (
        <TextField
          ref={ref}
          label="Name"
          value={value}
          autoComplete="name"
          onChange={(e) => {
            setValue(e.target.value);
            onChange(e.target.value);
          }}
        />
      );
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Lumi");
    expect(onChange).toHaveBeenLastCalledWith("Lumi");
    expect(ref.current).toBe(screen.getByRole("textbox"));
    expect(ref.current).toHaveAttribute("autocomplete", "name");
  });

  it("is reachable by keyboard and disabled fields are skipped", async () => {
    render(
      <>
        <TextField label="First" />
        <TextField label="Second" disabled />
        <TextField label="Third" />
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "First" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Third" })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Second" })).toBeDisabled();
  });

  it("gives every field its own ids", () => {
    render(
      <>
        <TextField label="A" hint="a" />
        <TextField label="B" hint="b" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "A" })).toHaveAccessibleDescription("a");
    expect(screen.getByRole("textbox", { name: "B" })).toHaveAccessibleDescription("b");
  });
});

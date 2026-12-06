import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { cn, WordTile } from "@/components/ui";

describe("<WordTile /> (DES-002)", () => {
  it("is a native button with the word as its name and calls onClick", async () => {
    const onClick = vi.fn();
    render(<WordTile onClick={onClick}>cómo</WordTile>);
    const tile = screen.getByRole("button", { name: "cómo" });
    expect(tile).toHaveAttribute("type", "button");
    expect(tile).not.toHaveAttribute("aria-pressed");
    await userEvent.click(tile);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("uses the shared look: 48 px min, chip radius, 3D neutral shadow, body-lg text", () => {
    render(<WordTile>hola</WordTile>);
    expect(screen.getByRole("button")).toHaveClass(
      "min-h-12",
      "rounded-chip",
      "border-2",
      "shadow-3d-neutral",
      "text-body-lg",
      "focus-visible:focus-ring",
    );
  });

  it("is a toggle with aria-pressed when selected is given", () => {
    const { rerender } = render(<WordTile selected={false}>hola</WordTile>);
    expect(screen.getByRole("button", { name: "hola" })).toHaveAttribute("aria-pressed", "false");
    rerender(<WordTile selected>hola</WordTile>);
    const tile = screen.getByRole("button", { name: "hola" });
    expect(tile).toHaveAttribute("aria-pressed", "true");
    expect(tile).toHaveClass("bg-primary-tint", "border-primary", "shadow-3d-soft");
  });

  it("matched tiles are muted and flat", () => {
    render(
      <WordTile matched disabled>
        hello
      </WordTile>,
    );
    const tile = screen.getByRole("button", { name: "hello" });
    expect(tile).toBeDisabled();
    expect(tile).toHaveAttribute("data-matched");
    expect(tile).toHaveClass("bg-surface-raised", "text-fg-muted");
    expect(tile.className).not.toMatch(/shadow-3d/);
  });

  it("placeholder keeps the size but is hidden from assistive tech", () => {
    const { container } = render(<WordTile placeholder>cómo</WordTile>);
    expect(screen.queryByRole("button")).toBeNull();
    const slot = container.querySelector("[data-placeholder]")!;
    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot).toHaveClass("min-h-12", "text-transparent");
  });

  it.each([
    ["correct", "bg-success-soft"],
    ["incorrect", "bg-danger-tint"],
  ] as const)("%s status shows an icon and the feedback colours", (status, fill) => {
    render(<WordTile status={status}>hola</WordTile>);
    const tile = screen.getByRole("button", { name: "hola" });
    expect(tile).toHaveAttribute("data-status", status);
    expect(tile).toHaveClass(fill);
    expect(tile.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("type-scale classes don't swallow text colours in cn()", () => {
    expect(cn("text-body-lg text-fg", "text-primary")).toBe("text-body-lg text-primary");
    expect(cn("text-body text-fg-muted", "text-heading")).toBe("text-fg-muted text-heading");
    expect(cn("ease-out-soft", "ease-spring")).toBe("ease-spring");
  });
});

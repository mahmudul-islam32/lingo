import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatTile } from "../StatTile";

describe("StatTile inline (DES-009 9.14)", () => {
  it("renders the label in text-caption, after the value visually, before it in the DOM", () => {
    render(<StatTile layout="inline" tone="green" label="Lessons done" value="7" />);
    const label = screen.getByText("Lessons done");
    expect(label).toHaveClass("text-caption", "text-fg-muted");
    expect(label).not.toHaveClass("text-body");
    const value = screen.getByText("7");
    expect(label.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

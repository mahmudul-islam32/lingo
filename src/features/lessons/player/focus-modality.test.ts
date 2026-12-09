import { afterEach, describe, expect, it, vi } from "vitest";
import {
  focusForModality,
  lastInputModality,
  resetInputModality,
  trackInputModality,
} from "./focus-modality";

/**
 * DES-003 (3.21 and the LessonPlayer focus note): programmatic focus draws no ring after a
 * page load or a pointer action, and keeps the browser default after keyboard input.
 */
describe("focusForModality", () => {
  afterEach(() => {
    resetInputModality();
    vi.restoreAllMocks();
  });

  it("starts as 'pointer' (a page load is not keyboard input)", () => {
    expect(lastInputModality()).toBe("pointer");
  });

  it("passes focusVisible: false after a page load or a pointer action", () => {
    trackInputModality();
    const button = document.createElement("button");
    document.body.append(button);
    const focus = vi.spyOn(button, "focus");
    focusForModality(button);
    expect(focus).toHaveBeenLastCalledWith({ focusVisible: false });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    document.dispatchEvent(new MouseEvent("mousedown"));
    focusForModality(button);
    expect(focus).toHaveBeenLastCalledWith({ focusVisible: false });
    expect(button).toHaveFocus();
    button.remove();
  });

  it("keeps the default (ring) after keyboard input", () => {
    trackInputModality();
    const button = document.createElement("button");
    document.body.append(button);
    const focus = vi.spyOn(button, "focus");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(lastInputModality()).toBe("keyboard");
    focusForModality(button);
    expect(focus).toHaveBeenLastCalledWith();
    button.remove();
  });

  it("ignores modifier shortcuts and a missing element", () => {
    trackInputModality();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", metaKey: true }));
    expect(lastInputModality()).toBe("pointer");
    expect(() => focusForModality(null)).not.toThrow();
  });
});

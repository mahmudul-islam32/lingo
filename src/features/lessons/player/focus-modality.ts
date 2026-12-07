/**
 * Programmatic focus without a stray focus ring for touch and mouse users (DES-003 3.21).
 *
 * The player moves focus on its own (prompt heading, "Start", feedback "Continue"). After a
 * page load or a pointer action that focus should not draw a ring; after a key press it
 * must (keyboard users need to see where they are). Browsers decide `:focus-visible` for
 * script focus from the last input, but not consistently, so we pass `focusVisible: false`
 * explicitly unless the last input was the keyboard.
 */
export type InputModality = "keyboard" | "pointer";

let lastInput: InputModality = "pointer"; // a page load counts as "not keyboard"
let installed = false;

function onKeyDown(event: KeyboardEvent) {
  // Modifier-only presses (e.g. Cmd to switch apps) say nothing about navigation.
  if (event.metaKey || event.altKey || event.ctrlKey) return;
  lastInput = "keyboard";
}

function onPointerDown() {
  lastInput = "pointer";
}

/** Starts tracking the last input (idempotent; capture phase so nothing can hide it). */
export function trackInputModality(doc: Document = document): void {
  if (installed) return;
  installed = true;
  doc.addEventListener("keydown", onKeyDown, true);
  doc.addEventListener("pointerdown", onPointerDown, true);
  doc.addEventListener("mousedown", onPointerDown, true);
  doc.addEventListener("touchstart", onPointerDown, { capture: true, passive: true });
}

/** The last input seen ("pointer" until a key is pressed). */
export function lastInputModality(): InputModality {
  return lastInput;
}

/** Test hook: forget the last input. */
export function resetInputModality(value: InputModality = "pointer"): void {
  lastInput = value;
}

/** `FocusOptions` with `focusVisible` (not in every TS DOM lib yet). */
type FocusOptionsWithVisible = FocusOptions & { focusVisible?: boolean };

/**
 * Focuses `element`; the ring shows only when the last input was the keyboard (keeps the
 * browser default for keyboard users).
 */
export function focusForModality(element: HTMLElement | null | undefined): void {
  if (!element) return;
  if (lastInput === "keyboard") {
    element.focus();
    return;
  }
  const options: FocusOptionsWithVisible = { focusVisible: false };
  element.focus(options);
}

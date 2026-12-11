"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import type { Slug } from "@/contracts";
import { cn, linkButtonClassName } from "@/components/ui";
import { lessonHref } from "../rules";
import { COMPLETED_CAPTION, REPLAY_TEXT } from "./copy";

/** Space kept free under the popover for the bottom navigation (flip above it). */
const BOTTOM_NAV_CLEARANCE = 96;
/** Minimum distance from the viewport edges. */
const EDGE = 12;
/** Gap between the node title and the popover; the caret sits in it. */
const GAP = 10;

interface Placement {
  top: number;
  left: number;
  caretLeft: number;
  above: boolean;
}

function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

export interface DoneNodeProps {
  lessonId: Slug;
  title: string;
  className: string;
  describedBy?: string;
  controlRef?: Ref<HTMLButtonElement>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (lessonId: Slug) => void;
  children: ReactNode;
}

/**
 * A completed node (DES-004 4.10): a button with `aria-haspopup="dialog"` that opens a small
 * anchored popover (title, "Completed", "Start again" → the lesson route). The popover is a
 * non-modal `role="dialog"` labelled by its title: focus moves to "Start again" and stays
 * in it (Tab is trapped); Escape or a tap outside closes it and returns focus to the node.
 * It sits 10 px under the node title with a caret, kept inside the viewport, and flips
 * above the node when it would cross the bottom navigation.
 */
export function DoneNode({
  lessonId,
  title,
  className,
  describedBy,
  controlRef,
  open,
  onOpenChange,
  onNavigate,
  children,
}: DoneNodeProps) {
  const titleId = useId();
  const dialogId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLAnchorElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);

  function close(returnFocus: boolean) {
    onOpenChange(false);
    setPlacement(null);
    if (returnFocus) buttonRef.current?.focus();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const button = buttonRef.current;
    const popover = popoverRef.current;
    const item = button?.parentElement;
    if (!button || !popover || !item) return;
    const itemRect = item.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const centre = buttonRect.left + buttonRect.width / 2;
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    const left = Math.min(
      Math.max(centre - width / 2, EDGE),
      Math.max(EDGE, viewport - EDGE - width),
    );
    const below = buttonRect.bottom + GAP;
    const above = below + height > window.innerHeight - BOTTOM_NAV_CLEARANCE;
    const top = above ? buttonRect.top - GAP - height : below;
    setPlacement({
      top: top - itemRect.top,
      left: left - itemRect.left,
      caretLeft: centre - left,
      above,
    });
  }, [open]);

  useEffect(() => {
    if (open && placement) actionRef.current?.focus();
  }, [open, placement]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      onOpenChange(false);
      setPlacement(null);
      // After the tap's own default focus handling, so focus lands on the node.
      const button = buttonRef.current;
      setTimeout(() => button?.focus({ preventScroll: true }), 0);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onOpenChange]);

  function onPopoverKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") {
      // One control: focus stays on "Start again" (trap).
      event.preventDefault();
      actionRef.current?.focus();
    }
  }

  return (
    <>
      <button
        ref={mergeRefs(buttonRef, controlRef)}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-describedby={describedBy}
        data-state="completed"
        className={className}
        onClick={() => (open ? close(false) : onOpenChange(true))}
      >
        {children}
      </button>
      {open && (
        <div
          ref={popoverRef}
          id={dialogId}
          role="dialog"
          aria-labelledby={titleId}
          data-testid="done-node-popover"
          data-placement={placement?.above ? "above" : "below"}
          onKeyDown={onPopoverKeyDown}
          style={
            placement
              ? { top: placement.top, left: placement.left }
              : { visibility: "hidden", top: 0, left: 0 }
          }
          className={cn(
            "absolute z-30 flex w-56 flex-col gap-1 rounded-card border-2 border-border bg-surface p-3.5 text-left",
            // The one blur shadow in the app: overlays only (DES-004).
            "shadow-[0_3px_0_var(--color-border),0_12px_32px_rgb(15_23_42/0.16)]",
            "motion-safe:animate-fade-in",
          )}
        >
          {placement && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute size-3.5 rotate-45 border-border bg-surface",
                placement.above
                  ? "-bottom-[9px] border-r-2 border-b-2"
                  : "-top-[9px] border-t-2 border-l-2",
              )}
              style={{ left: placement.caretLeft - 7 }}
            />
          )}
          <p id={titleId} className="text-body-lg font-bold break-words text-fg">
            {title}
          </p>
          <p className="text-caption text-fg-muted">{COMPLETED_CAPTION}</p>
          <Link
            ref={actionRef}
            href={lessonHref(lessonId)}
            onClick={() => onNavigate?.(lessonId)}
            onKeyDown={(event: KeyboardEvent<HTMLAnchorElement>) => {
              if (event.key === " ") {
                event.preventDefault();
                event.currentTarget.click();
              }
            }}
            className={cn(linkButtonClassName("primary", "md"), "mt-2 min-h-11 w-full text-body")}
          >
            {REPLAY_TEXT}
          </Link>
        </div>
      )}
    </>
  );
}

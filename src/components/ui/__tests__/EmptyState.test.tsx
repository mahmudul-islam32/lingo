import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useEffect, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState, PageHeader } from "@/components/ui";

describe("<EmptyState /> (DES-005)", () => {
  it("is a region named by its h2 heading, with decorative Lumi", () => {
    render(<EmptyState title="Nothing to review yet" body="Mistakes you make show up here." />);
    const region = screen.getByRole("region", { name: "Nothing to review yet" });
    expect(screen.getByRole("heading", { level: 2, name: "Nothing to review yet" })).toHaveClass(
      "text-heading",
    );
    expect(screen.getByText("Mistakes you make show up here.")).toHaveClass(
      "text-body",
      "text-fg-muted",
      "max-w-70",
    );
    const lumi = region.querySelector("svg[data-pose]")!;
    expect(lumi).toHaveAttribute("data-pose", "idle");
    expect(lumi.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("supports other heading levels and poses", () => {
    const { rerender } = render(
      <EmptyState title="You're offline" headingLevel={1} pose="ember" />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "You're offline" })).toBeInTheDocument();
    expect(document.querySelector("[data-pose='ember']")).not.toBeNull();
    rerender(<EmptyState title="No topics" headingLevel={3} />);
    expect(screen.getByRole("heading", { level: 3, name: "No topics" })).toBeInTheDocument();
  });

  it("works under a PageHeader with exactly one h1", () => {
    render(
      <>
        <PageHeader title="Review" backHref="/practice" />
        <EmptyState title="Nothing to review yet" />
      </>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders an href action as a real link styled as the primary button", () => {
    render(<EmptyState title="No lessons yet" action={{ label: "Go to Learn", href: "/" }} />);
    const link = screen.getByRole("link", { name: "Go to Learn" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass(
      "bg-primary",
      "min-h-14",
      "w-full",
      "max-w-80",
      "focus-visible:focus-ring",
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders onClick actions as buttons, the secondary one as a quiet text button", async () => {
    const retry = vi.fn();
    const home = vi.fn();
    render(
      <EmptyState
        title="You're offline"
        action={{ label: "Try again", onClick: retry }}
        secondaryAction={{ label: "Go home", onClick: home }}
      />,
    );
    const primary = screen.getByRole("button", { name: "Try again" });
    const secondary = screen.getByRole("button", { name: "Go home" });
    expect(primary).toHaveClass("bg-primary");
    expect(secondary).toHaveClass("bg-transparent", "min-h-11");
    await userEvent.click(primary);
    await userEvent.click(secondary);
    expect(retry).toHaveBeenCalledOnce();
    expect(home).toHaveBeenCalledOnce();
  });

  it("has a secondary href action as a link", () => {
    render(
      <EmptyState
        title="Nothing here"
        action={{ label: "Go to Practice", href: "/practice" }}
        secondaryAction={{ label: "Go to Learn", href: "/" }}
      />,
    );
    expect(screen.getByRole("link", { name: "Go to Learn" })).toHaveClass(
      "min-h-11",
      "text-primary",
    );
  });

  it("is top-aligned on a page and has no offset inline", () => {
    const { rerender } = render(<EmptyState title="Empty" />);
    const region = screen.getByRole("region", { name: "Empty" });
    expect(region).toHaveClass("pt-[15vh]");
    expect(region).not.toHaveClass("justify-center");
    rerender(<EmptyState title="Empty" placement="inline" />);
    expect(region).not.toHaveClass("pt-[15vh]");
    expect(region).toHaveAttribute("data-placement", "inline");
  });

  it("renders no action area without an action", () => {
    render(<EmptyState title="Empty" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("exposes the heading through headingRef as a ringless focus target (DES-008)", () => {
    function Screen() {
      const ref = useRef<HTMLHeadingElement>(null);
      useEffect(() => ref.current?.focus(), []);
      return <EmptyState title="Nothing to review yet" headingRef={ref} />;
    }
    render(<Screen />);
    const heading = screen.getByRole("heading", { level: 2, name: "Nothing to review yet" });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(heading).toHaveClass("outline-none");
  });

  it("keeps the heading unfocusable without headingRef (DES-008)", () => {
    const ref = createRef<HTMLHeadingElement>();
    const { rerender } = render(<EmptyState title="Empty" />);
    const heading = screen.getByRole("heading", { name: "Empty" });
    expect(heading).not.toHaveAttribute("tabindex");
    expect(heading).not.toHaveClass("outline-none");
    rerender(<EmptyState title="Empty" headingRef={ref} />);
    expect(ref.current).toBe(screen.getByRole("heading", { name: "Empty" }));
  });
});

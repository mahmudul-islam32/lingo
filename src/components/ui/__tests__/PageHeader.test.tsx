import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HeartIcon, PageHeader } from "@/components/ui";

describe("<PageHeader /> (DES-005)", () => {
  it("renders the title as the page h1 in the tab size by default", () => {
    render(<PageHeader title="Practice" />);
    const heading = screen.getByRole("heading", { level: 1, name: "Practice" });
    expect(heading).toHaveClass("text-title");
    expect(heading.closest("header")).toHaveAttribute("data-size", "tab");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("can render an h2 and uses the given title id", () => {
    render(<PageHeader title="Leagues" level={2} titleId="leagues-title" />);
    const heading = screen.getByRole("heading", { level: 2, name: "Leagues" });
    expect(heading).toHaveAttribute("id", "leagues-title");
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("renders a labelled 44 px back link and the sub-page title size", () => {
    render(<PageHeader title="Life in Germany" backHref="/practice" />);
    const back = screen.getByRole("link", { name: "Back" });
    expect(back).toHaveAttribute("href", "/practice");
    expect(back).toHaveClass("size-11", "focus-visible:focus-ring");
    expect(back.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("heading", { level: 1, name: "Life in Germany" })).toHaveClass(
      "text-heading",
    );
  });

  it("renders a back button with a custom label when only onBack is given", async () => {
    const onBack = vi.fn();
    render(<PageHeader title="Review" onBack={onBack} backLabel="Back to Practice" />);
    const back = screen.getByRole("button", { name: "Back to Practice" });
    await userEvent.click(back);
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("keeps the back control before the heading in tab order and reading order", () => {
    render(<PageHeader title="Review" backHref="/practice" />);
    const back = screen.getByRole("link", { name: "Back" });
    const heading = screen.getByRole("heading", { name: "Review" });
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("lets size override the default", () => {
    render(<PageHeader title="Profile" backHref="/" size="tab" />);
    expect(screen.getByRole("heading", { name: "Profile" })).toHaveClass("text-title");
  });

  it("renders the description and the trailing slot", () => {
    render(
      <PageHeader
        title="Practice"
        description="Practise a finished lesson."
        trailing={
          <span>
            <HeartIcon /> 5 <span className="sr-only">hearts</span>
          </span>
        }
      />,
    );
    const description = screen.getByText("Practise a finished lesson.");
    expect(description).toHaveClass("text-body", "text-fg-muted");
    // DES-005 review: never clamped (no hidden text at 375 px or 200 % zoom).
    expect(description.className).not.toMatch(/line-clamp/);
    expect(screen.getByText("hearts")).toBeInTheDocument();
  });

  it("is sticky only when asked", () => {
    const { rerender } = render(<PageHeader title="Practice" />);
    const header = screen.getByRole("heading").closest("header")!;
    expect(header).not.toHaveClass("sticky");
    rerender(<PageHeader title="Practice" sticky />);
    expect(header).toHaveClass("sticky", "top-0", "bg-canvas");
  });

  it("keeps 6 px above and below a wrapped title, still 56 px tall for one line (DES-009 9.10)", () => {
    render(<PageHeader title="A title long enough to wrap at 200 % zoom" />);
    const row = screen.getByRole("heading", { level: 1 }).parentElement!;
    expect(row).toHaveClass("min-h-14", "py-1.5", "items-center");
  });
});

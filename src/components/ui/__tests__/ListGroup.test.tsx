import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, ListGroup, ListRow, Switch } from "@/components/ui";

describe("<ListGroup /> and <ListRow /> (DES-007)", () => {
  it("is a region named by its label, holding a list of rows", () => {
    render(
      <ListGroup label="Settings">
        <ListRow title="Course" value="German" />
        <ListRow title="Daily goal" value="20 XP / day" />
      </ListGroup>,
    );
    const region = screen.getByRole("region", { name: "Settings" });
    expect(screen.getByRole("heading", { level: 2, name: "Settings" })).toHaveClass("eyebrow");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(region.querySelector("ul")).toHaveClass("rounded-card", "shadow-3d-card");
    expect(items[1]).toHaveClass("not-first:before:left-4", "not-first:before:h-px");
  });

  it("can use an h3 label and works without a label", () => {
    const { rerender } = render(
      <ListGroup label="Account" labelLevel={3}>
        <ListRow title="Email" />
      </ListGroup>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Account" })).toBeInTheDocument();
    rerender(
      <ListGroup>
        <ListRow title="Email" />
      </ListGroup>,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByRole("list")).toBeInTheDocument();
  });

  it("makes the whole row one link with title and value in its name", () => {
    render(
      <ListGroup>
        <ListRow title="Review" description="3 to review" href="/review" leading={<svg />} />
      </ListGroup>,
    );
    const link = screen.getByRole("link", { name: "Review 3 to review" });
    expect(link).toHaveAttribute("href", "/review");
    expect(link).toHaveClass("min-h-14", "focus-visible:focus-ring");
    expect(link.querySelectorAll("svg[aria-hidden='true']").length).toBeGreaterThanOrEqual(1);
  });

  it("makes the whole row one button when onClick is given", async () => {
    const onClick = vi.fn();
    render(
      <ListGroup>
        <ListRow title="Start level" value="A1" onClick={onClick} />
      </ListGroup>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Start level A1" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("lets a long value wrap instead of overflowing the row", () => {
    render(
      <ListGroup>
        <ListRow
          title="Goal date"
          value="Finish A2 by 12 Mar 2027"
          trailing={
            <Button variant="ghost" size="sm" aria-label="Change goal date">
              Change
            </Button>
          }
        />
        <ListRow title="A very long lesson title without a value" href="/lesson" />
      </ListGroup>,
    );
    const value = screen.getByText("Finish A2 by 12 Mar 2027");
    expect(value).toHaveClass("flex-1", "text-balance", "text-right");
    expect(value).not.toHaveClass("shrink-0");
    // Title and value split the row; neither may shrink below its longest word (no min-w-0).
    const titleColumn = screen.getByText("Goal date").parentElement;
    expect(titleColumn).toHaveClass("flex-1");
    expect(titleColumn).not.toHaveClass("min-w-0");
    // Without a value the title column takes the free space and may wrap itself.
    expect(screen.getByText("A very long lesson title without a value").parentElement).toHaveClass(
      "min-w-0",
      "flex-1",
    );
  });

  it("keeps a static row with its own trailing control", () => {
    render(
      <ListGroup>
        <ListRow
          title="Daily goal"
          value="20 XP"
          trailing={
            <Button variant="ghost" size="sm">
              Change
            </Button>
          }
        />
      </ListGroup>,
    );
    expect(screen.getByRole("button", { name: "Change" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("<ListRow /> reflow at 200 % zoom (DES-009)", () => {
  it("wraps title, value and trailing control onto their own lines in a narrow card", () => {
    render(
      <ListGroup>
        <ListRow
          title="Daily goal"
          value="10 XP / day"
          trailing={
            <Button variant="ghost" size="sm">
              Change
            </Button>
          }
        />
        <ListRow title="Account" value="Guest" href="/account" />
      </ListGroup>,
    );
    // The card is the container the rows measure (15rem = 240 px).
    expect(screen.getByRole("list")).toHaveClass("@container");
    const titleColumn = screen.getByText("Daily goal").parentElement!;
    const row = titleColumn.parentElement!;
    expect(row).toHaveClass("@max-[15rem]:flex-wrap");
    expect(titleColumn).toHaveClass("@max-[15rem]:basis-full");
    const value = screen.getByText("10 XP / day");
    // Wide: right-aligned; narrow: left-aligned under the title.
    expect(value).toHaveClass("text-right", "@max-[15rem]:text-left");
    const trailing = screen.getByRole("button", { name: "Change" }).parentElement!;
    expect(trailing).toHaveClass("shrink-0", "@max-[15rem]:basis-full");
    // A link row wraps too; its chevron stays with the value (no basis-full on it).
    const link = screen.getByRole("link", { name: /Account/ });
    expect(link).toHaveClass("@max-[15rem]:flex-wrap");
    expect(link.querySelector("svg")).not.toHaveClass("@max-[15rem]:basis-full");
  });
});

describe("<ListRow /> leading tile at 200 % zoom (DES-009 9.20)", () => {
  it("hides the decorative leading tile in a card narrower than 15rem", () => {
    render(
      <ListGroup>
        <ListRow
          title="Life in Germany"
          leading={<span data-testid="tile">B</span>}
          href="/topics"
        />
      </ListGroup>,
    );
    const wrapper = screen.getByTestId("tile").parentElement!;
    expect(wrapper).toHaveAttribute("aria-hidden", "true");
    expect(wrapper).toHaveClass("inline-flex", "shrink-0", "@max-[15rem]:hidden");
  });
});

describe("<ListRow /> heading, ids and below slot (DES-008)", () => {
  it("renders the title as a heading with an id that can label the row's Switch", async () => {
    function Row() {
      const [on, setOn] = useState(true);
      return (
        <ListGroup label="Settings">
          <ListRow
            id="sound"
            title="Sound effects"
            titleAs="h3"
            titleId="sound-title"
            trailing={<Switch aria-labelledby="sound-title" checked={on} onCheckedChange={setOn} />}
          />
        </ListGroup>
      );
    }
    render(<Row />);
    const heading = screen.getByRole("heading", { level: 3, name: "Sound effects" });
    expect(heading).toHaveAttribute("id", "sound-title");
    expect(heading).toHaveClass("text-body-lg", "font-semibold");
    expect(heading.parentElement!.tagName).toBe("DIV");
    expect(screen.getByRole("listitem")).toHaveAttribute("id", "sound");
    const sw = screen.getByRole("switch", { name: "Sound effects" });
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
  });

  it("keeps a link row's title heading inside the link", () => {
    render(
      <ListGroup>
        <ListRow title="Review" titleAs="h3" description="3 to review" href="/review" />
      </ListGroup>,
    );
    const link = screen.getByRole("link", { name: "Review 3 to review" });
    expect(link.querySelector("h3")).toHaveTextContent("Review");
  });

  it("never puts a heading inside a button row", () => {
    render(
      <ListGroup>
        <ListRow title="Start level" titleAs="h3" titleId="lvl" onClick={() => {}} />
      </ListGroup>,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Start level" });
    expect(button.querySelector("#lvl")!.tagName).toBe("SPAN");
    expect(button.querySelector("div")).toBeNull();
  });

  it("renders below content inside the item, outside the row's control", () => {
    render(
      <ListGroup>
        <ListRow
          title="Daily goal"
          value="20 XP / day"
          href="/goal"
          below={<p role="alert">Could not save. Try again.</p>}
        />
      </ListGroup>,
    );
    const alert = screen.getByRole("alert");
    expect(screen.getByRole("listitem")).toContainElement(alert);
    expect(screen.getByRole("link")).not.toContainElement(alert);
    expect(screen.getByRole("link", { name: "Daily goal 20 XP / day" })).toBeInTheDocument();
  });

  it("renders a plain span title and no id by default", () => {
    render(
      <ListGroup>
        <ListRow title="Email" />
      </ListGroup>,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("Email").tagName).toBe("SPAN");
    expect(screen.getByRole("listitem")).not.toHaveAttribute("id");
  });
});

describe("<Switch /> (DES-007)", () => {
  function Harness({ onChange }: { onChange?: (v: boolean) => void }) {
    const [on, setOn] = useState(true);
    return (
      <Switch
        label="Sound effects"
        checked={on}
        onCheckedChange={(v) => {
          setOn(v);
          onChange?.(v);
        }}
      />
    );
  }

  it("is a named switch with aria-checked that toggles by click and Space", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const sw = screen.getByRole("switch", { name: "Sound effects" });
    expect(sw).toHaveAttribute("aria-checked", "true");
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
    sw.focus();
    await userEvent.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "true");
    expect(onChange).toHaveBeenNthCalledWith(1, false);
    expect(onChange).toHaveBeenNthCalledWith(2, true);
  });

  it("has a 44 px hit area and the >= 3:1 off track", () => {
    render(<Switch label="Sound" checked={false} onCheckedChange={() => {}} />);
    const sw = screen.getByRole("switch", { name: "Sound" });
    expect(sw).toHaveClass("min-h-11", "focus-visible:focus-ring");
    expect(sw.firstElementChild).toHaveClass("bg-border-input");
  });

  it("does not toggle when disabled", async () => {
    const onChange = vi.fn();
    render(<Switch label="Sound" checked onCheckedChange={onChange} disabled />);
    await userEvent.click(screen.getByRole("switch"));
    expect(onChange).not.toHaveBeenCalled();
  });
});

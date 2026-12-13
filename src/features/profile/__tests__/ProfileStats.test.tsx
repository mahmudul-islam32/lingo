import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfileStats } from "../components/ProfileStats";

const VALUES = { streakDays: 3, totalXp: 1250, lessonsDone: 7, startLevel: "A1" };

describe("ProfileStats (PLT-026, FIX-020)", () => {
  it("shows the four stats in a grid that is one column under 240 px", () => {
    render(<ProfileStats status="success" values={VALUES} />);
    const grid = screen.getByTestId("profile-stats");
    expect(grid).toHaveClass("grid-cols-2", "max-[239px]:grid-cols-1");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(grid).toHaveTextContent("1,250");
    expect(grid).toHaveTextContent("Start level");
  });

  it("the loading skeleton uses the same grid", () => {
    render(<ProfileStats status="loading" values={null} />);
    expect(screen.getByRole("status", { name: "Loading stats" })).toHaveClass(
      "grid-cols-2",
      "max-[239px]:grid-cols-1",
    );
  });

  it("a course without levels shows a dash for the start level", () => {
    render(<ProfileStats status="success" values={{ ...VALUES, startLevel: null }} />);
    expect(screen.getByTestId("profile-stats")).toHaveTextContent("–");
  });
});

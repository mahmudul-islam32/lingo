import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings } from "@/contracts";
import { createFullHearts } from "@/features/gamification";
import { ListGroup } from "@/components/ui";
import { PracticeScreen, TopicsRow } from "@/features/path";
import { createGermanTopicsFixtureRepository } from "@/lib/content/__fixtures__/german-topics-fixture";
import { ContentRepositoryProvider, type BundledContentRepository } from "@/lib/content";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { createStubSession } from "../../../gamification/hooks/__tests__/session-stub";

const mocks = vi.hoisted(() => ({ session: null as unknown }));
vi.mock("@/lib/offline", () => ({ getLocalSession: async () => mocks.session }));

const NOW = new Date("2026-11-30T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  const session = createStubSession();
  mocks.session = session;
  session.progress.listLessonResults.mockResolvedValue([]);
  session.progress.getHearts.mockResolvedValue(createFullHearts(NOW));
  session.profile.findSettings.mockResolvedValue({ courseId: "en-de" } as Settings);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderPractice(repository: BundledContentRepository) {
  return renderWithQueryClient(
    <ContentRepositoryProvider repository={repository}>
      <PracticeScreen timeZone="UTC" />
    </ContentRepositoryProvider>,
    { client: createTestQueryClient() },
  );
}

const renderRow = (count: number) =>
  render(
    <ListGroup>
      <TopicsRow count={count} />
    </ListGroup>,
  );
const TOPICS_LINK = /^Life in Germany \d+ topics? for everyday situations$/;

describe("TopicsRow (GAM-016 AC1, AC2; DES-005 5.05)", () => {
  it("one link row to /topics named by its visible text", () => {
    renderRow(7);
    const link = screen.getByRole("link", {
      name: "Life in Germany 7 topics for everyday situations",
    });
    expect(link).toHaveAttribute("href", "/topics");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("has no overriding aria-label, so axe label-content-name-mismatch passes", async () => {
    renderRow(7);
    expect(screen.getByRole("link")).not.toHaveAttribute("aria-label");
    const results = await axe.run(document.body, {
      runOnly: ["label-content-name-mismatch"],
    });
    expect(results.violations).toEqual([]);
  });

  it("singular count", () => {
    renderRow(1);
    expect(
      screen.getByRole("link", { name: "Life in Germany 1 topic for everyday situations" }),
    ).toBeInTheDocument();
  });

  it("renders nothing without topics", () => {
    renderRow(0);
    expect(screen.queryByRole("listitem")).toBeNull();
  });
});

describe("Practice with topics (GAM-016 AC1, AC2; DES-005 5.03)", () => {
  it("a new learner: the empty state first, then the topics row", async () => {
    renderPractice(createGermanTopicsFixtureRepository());
    const row = await screen.findByRole("link", { name: TOPICS_LINK });
    const empty = await screen.findByText("Finish your first lesson to practise it here.");
    expect(empty.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hides the row for a course without topics", async () => {
    renderPractice(createGermanTopicsFixtureRepository(null));
    await screen.findByText("Finish your first lesson to practise it here.");
    expect(screen.queryByRole("link", { name: /Life in Germany/ })).toBeNull();
  });

  it("hides the row when the topics can't be read", async () => {
    const repository = createGermanTopicsFixtureRepository();
    vi.spyOn(repository, "getTopics").mockRejectedValue(new Error("chunk failed"));
    renderPractice(repository);
    await screen.findByText("Finish your first lesson to practise it here.");
    expect(screen.queryByRole("link", { name: /Life in Germany/ })).toBeNull();
  });
});

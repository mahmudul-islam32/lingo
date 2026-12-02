import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings } from "@/contracts";
import { createFullHearts } from "@/features/gamification";
import { PracticeScreen, TopicsCardView } from "@/features/path";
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

/** Accessible name from visible parts joined by sr-only commas (browsers vary the spaces). */
function nameOf(...parts: string[]): RegExp {
  const escape = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${parts.map(escape).join("\\s*,\\s*")}$`);
}

describe("TopicsCardView (GAM-016 AC1, AC2)", () => {
  it("one link to /topics named by its visible text: title, line and count", () => {
    render(<TopicsCardView count={7} />);
    const link = screen.getByRole("link", {
      name: nameOf("Life in Germany", "Lessons for everyday situations", "7 topics"),
    });
    expect(link).toHaveAttribute("href", "/topics");
    expect(link).toHaveTextContent("Life in Germany");
    expect(link).toHaveTextContent("Lessons for everyday situations");
    expect(link).toHaveTextContent("7 topics");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("has no overriding aria-label, so axe label-content-name-mismatch passes", async () => {
    render(<TopicsCardView count={7} />);
    expect(screen.getByRole("link")).not.toHaveAttribute("aria-label");
    const results = await axe.run(document.body, {
      runOnly: ["label-content-name-mismatch"],
    });
    expect(results.violations).toEqual([]);
  });

  it("singular count", () => {
    render(<TopicsCardView count={1} />);
    expect(
      screen.getByRole("link", {
        name: nameOf("Life in Germany", "Lessons for everyday situations", "1 topic"),
      }),
    ).toBeInTheDocument();
  });

  it("renders nothing without topics", () => {
    const { container } = render(<TopicsCardView count={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Practice with topics (GAM-016 AC1, AC2)", () => {
  it("shows the card below the Review card and above the finished lessons", async () => {
    renderPractice(createGermanTopicsFixtureRepository());
    const card = await screen.findByRole("link", {
      name: nameOf("Life in Germany", "Lessons for everyday situations", "2 topics"),
    });
    const review = await screen.findByTestId("review-card");
    expect(review.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const empty = await screen.findByText("Finish your first lesson to practise it here.");
    expect(card.compareDocumentPosition(empty) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hides the card for a course without topics", async () => {
    renderPractice(createGermanTopicsFixtureRepository(null));
    await screen.findByText("Finish your first lesson to practise it here.");
    expect(screen.queryByTestId("topics-card")).toBeNull();
    expect(screen.queryByRole("link", { name: /Life in Germany/ })).toBeNull();
  });

  it("hides the card when the topics can't be read", async () => {
    const repository = createGermanTopicsFixtureRepository();
    vi.spyOn(repository, "getTopics").mockRejectedValue(new Error("chunk failed"));
    renderPractice(repository);
    await screen.findByText("Finish your first lesson to practise it here.");
    expect(screen.queryByTestId("topics-card")).toBeNull();
  });
});

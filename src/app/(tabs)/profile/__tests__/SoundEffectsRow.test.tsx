import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings } from "@/contracts";
import { createGuestProfileStore, guestProfileStore } from "@/features/profile";
import { openLocalSession, type LocalSession } from "@/lib/offline";
import { queryKeys } from "@/lib/query";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { SOUND_EFFECTS_LABEL, SOUND_EFFECTS_SAVE_ERROR, SoundEffectsRow } from "../SoundEffectsRow";

const { play } = vi.hoisted(() => ({ play: vi.fn() }));

vi.mock("@/features/lessons", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/lessons")>()),
  sharedSoundEffects: () => ({ play }),
}));

let session: LocalSession;

async function setup(soundEffectsEnabled = true) {
  const opened = openLocalSession({ forceMemory: true });
  const store = createGuestProfileStore({ loadSession: () => opened });
  await store.getState().init();
  session = await opened;
  const settings = await session.profile.updateSettings({
    courseId: "en-de",
    dailyGoalXp: 20,
    soundEffectsEnabled,
  });
  // The row saves through the app-wide store: point it at this test's memory session.
  guestProfileStore.setState({ updateSettings: store.getState().updateSettings });
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.settings(), settings);
  const user = userEvent.setup();
  renderWithQueryClient(
    <ul>
      <SoundEffectsRow />
    </ul>,
    { client },
  );
  const toggle = await screen.findByRole("switch", { name: SOUND_EFFECTS_LABEL });
  return { user, client, toggle };
}

describe("Profile sound effects row (LES-012, DES-007 Switch)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    play.mockReset();
  });

  it("is a switch named by the row title, on, and turns sound effects off, silently", async () => {
    const { user, client, toggle } = await setup(true);
    expect(screen.getByRole("heading", { name: SOUND_EFFECTS_LABEL })).toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "false"));
    expect((await session.profile.getSettings()).soundEffectsEnabled).toBe(false);
    expect(client.getQueryData<Settings>(queryKeys.settings())?.soundEffectsEnabled).toBe(false);
    expect(play).not.toHaveBeenCalled();
  });

  it("Space toggles the switch from the keyboard", async () => {
    const { user, toggle } = await setup(true);
    toggle.focus();
    await user.keyboard(" ");
    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "false"));
    expect((await session.profile.getSettings()).soundEffectsEnabled).toBe(false);
  });

  it("turning sound effects on saves and plays a preview chime", async () => {
    const { user, toggle } = await setup(false);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    await user.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "true"));
    expect((await session.profile.getSettings()).soundEffectsEnabled).toBe(true);
    expect(play).toHaveBeenCalledWith("correct");
  });

  it("shows an error and keeps the value when saving fails", async () => {
    const { user, toggle } = await setup(true);
    guestProfileStore.setState({
      updateSettings: () => Promise.reject(new Error("disk full")),
    });
    await user.click(toggle);

    expect(await screen.findByRole("alert")).toHaveTextContent(SOUND_EFFECTS_SAVE_ERROR);
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });
});

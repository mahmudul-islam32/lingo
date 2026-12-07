"use client";

import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Switch } from "@/components/ui";
import { settingsQuery } from "@/features/gamification";
import { sharedSoundEffects } from "@/features/lessons";
import {
  SettingsRow,
  SettingsRowError,
  SettingsRowSkeleton,
  useUpdateSettings,
} from "@/features/profile";

export const SOUND_EFFECTS_LABEL = "Sound effects";
export const SOUND_EFFECTS_SAVE_ERROR = "We couldn't save your sound setting. Try again.";

/**
 * Profile row "Sound effects" (LES-012; DES-007): a `Switch` named by the row title that
 * flips `Settings.soundEffectsEnabled` (default on); its state is `aria-checked` and the
 * knob position. Turning it on plays the "correct" chime
 * once, so the learner hears what they turned on. Lessons read the setting when they open.
 * Replaces PD-067 §6 ("no Sounds row"): a feature now reads the setting (PD-074).
 */
export function SoundEffectsRow() {
  const settings = useQuery(settingsQuery());
  const update = useUpdateSettings();
  const labelId = useId();
  const [failed, setFailed] = useState(false);

  if (settings.isPending) {
    return <SettingsRowSkeleton />;
  }
  const enabled = settings.data?.soundEffectsEnabled ?? true;

  async function toggle() {
    const next = !enabled;
    // Play inside the tap (a user gesture), before the save resolves.
    if (next) sharedSoundEffects().play("correct");
    try {
      await update.mutateAsync({ soundEffectsEnabled: next });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <SettingsRow
      label={SOUND_EFFECTS_LABEL}
      labelId={labelId}
      control={
        <Switch
          aria-labelledby={labelId}
          checked={enabled}
          onCheckedChange={() => void toggle()}
          data-testid="sound-effects-switch"
        />
      }
    >
      {failed && <SettingsRowError>{SOUND_EFFECTS_SAVE_ERROR}</SettingsRowError>}
    </SettingsRow>
  );
}

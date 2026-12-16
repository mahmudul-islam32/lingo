import type { Ref } from "react";
import type { CefrLevel } from "@/contracts";
import { Button } from "@/components/ui";
import type { StartLevelOption } from "@/features/profile";
import { RadioCardGroup } from "../../_shell/RadioCardGroup";
import { StepLayout } from "./StepLayout";

export const LEVEL_HEADING = "Where do you want to start?";
export const LEVEL_EYEBROW = "I want to start at";
export const LEVEL_BUBBLE = "Where shall we start?";

export interface LevelStepProps {
  headingId: string;
  headingRef: Ref<HTMLHeadingElement>;
  step: number;
  total: number;
  options: readonly StartLevelOption[];
  selected: CefrLevel;
  onSelect: (level: CefrLevel) => void;
  onBack: () => void;
  onContinue: () => void;
  /** Reached with Continue (its progress segment grows in). */
  forward?: boolean;
}

/**
 * Start level step (PLT-025 AC 1–6): one OptionCard per course level with content (same
 * style as the course step, PLT-026), the first one preselected by the flow, so
 * "Continue" is enabled at once.
 */
export function LevelStep({
  headingId,
  headingRef,
  step,
  total,
  options,
  selected,
  onSelect,
  onBack,
  onContinue,
  forward = false,
}: LevelStepProps) {
  return (
    <StepLayout
      headingId={headingId}
      headingRef={headingRef}
      title={LEVEL_HEADING}
      step={step}
      total={total}
      forward={forward}
      onBack={onBack}
      bubble={LEVEL_BUBBLE}
      eyebrow={LEVEL_EYEBROW}
      footer={
        <Button variant="primary" size="lg" fullWidth onClick={onContinue}>
          Continue
        </Button>
      }
    >
      <RadioCardGroup
        labelledBy={headingId}
        options={options.map((option) => ({
          value: option.level,
          label: option.label,
          description: option.description,
        }))}
        value={selected}
        onChange={onSelect}
      />
    </StepLayout>
  );
}

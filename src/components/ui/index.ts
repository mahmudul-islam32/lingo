/**
 * Shared presentational UI primitives (CTO-004). Import from `@/components/ui`.
 * No stores and no data access here (ARCHITECTURE §2 rule 5). Adding a component is
 * open to every dev; changing an existing one needs a note in the PR description.
 */
export { cn } from "./cn";
export {
  BRAND_HEX,
  MOTION,
  THEMES,
  TYPE_SCALE,
  type Theme,
  type TypeScaleStep,
  type TypeStep,
} from "./tokens";
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./Button";
export { IconButton, type IconButtonProps, type IconButtonSize } from "./IconButton";
export { Card, type CardElement, type CardPadding, type CardProps, type CardTone } from "./Card";
export {
  ProgressBar,
  type ProgressBarProps,
  type ProgressSize,
  type ProgressTone,
} from "./ProgressBar";
export { Dialog, Modal, type DialogProps, type ModalProps } from "./Dialog";
export {
  Toast,
  ToastProvider,
  useToast,
  type ToastAction,
  type ToastApi,
  type ToastOptions,
  type ToastProps,
  type ToastProviderProps,
  type ToastTone,
} from "./Toast";
export { HeartIcon, type GameIconSize, type HeartIconProps } from "./HeartIcon";
export { XpBadge, type XpBadgeProps } from "./XpBadge";
export { Skeleton, type SkeletonProps, type SkeletonShape } from "./Skeleton";
export { Spinner, type SpinnerProps, type SpinnerSize } from "./Spinner";
export { VisuallyHidden, type VisuallyHiddenProps } from "./VisuallyHidden";
export { Chip, type ChipProps, type ChipSize, type ChipTone } from "./Chip";
export { StatTile, type StatTileLayout, type StatTileProps, type StatTileTone } from "./StatTile";
export {
  OptionCard,
  type OptionCardLayout,
  type OptionCardProps,
  type OptionCardStatus,
} from "./OptionCard";
export { NavTab, navTabClassName, type NavTabProps } from "./NavTab";
export { TextField, type TextFieldProps } from "./TextField";
export { WordTile, type WordTileProps, type WordTileStatus } from "./WordTile";
export { PageHeader, type PageHeaderProps, type PageHeaderSize } from "./PageHeader";
export {
  EmptyState,
  type EmptyStateAction,
  type EmptyStatePlacement,
  type EmptyStateProps,
} from "./EmptyState";
export { ListGroup, ListRow, type ListGroupProps, type ListRowProps } from "./ListGroup";
export { Switch, type SwitchProps } from "./Switch";
export { linkButtonClassName, type LinkButtonSize, type LinkButtonVariant } from "./linkButton";
export {
  AlertIcon,
  BoltIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CrossIcon,
  FlameIcon,
  GearIcon,
  HomeIcon,
  LockIcon,
  SpeakerIcon,
  StarIcon,
  TargetIcon,
  TrophyIcon,
  UserIcon,
  type IconProps,
} from "./icons";
export { Lumi, LUMI_SIZE_PX, type LumiProps, type LumiSize } from "./Lumi";
export { LUMI_POSES, type LumiPose } from "./lumi-poses";
export { RichText, type RichTextProps } from "./RichText";

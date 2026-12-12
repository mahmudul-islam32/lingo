"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { GAME_CONFIG, type CefrLevel, type Course, type PathNode, type Slug } from "@/contracts";
import { Button, Card, Dialog, HeartIcon, Lumi, cn } from "@/components/ui";
import {
  LEVEL_PICKER_EVENT,
  courseEyebrowPrefix,
  type LevelPickerEventDetail,
} from "@/features/gamification";
import {
  buildPathSections,
  defaultExpandedLevel,
  findFrontier,
  findPathLesson,
  isLevelFullyLocked,
  pathNodeDisplay,
  resolvePathActivation,
  startLessonIndex,
  type PathLevelSection,
  type PathLevelState,
  type PathUnitSection,
} from "../rules";
import { ChevronIcon } from "./ChevronIcon";
import {
  COMING_SOON_TEXT,
  EMPTY_UNIT_TEXT,
  OK_TEXT,
  OUT_OF_HEARTS_FALLBACK,
  OUT_OF_HEARTS_TITLE,
  PRACTISE_TO_EARN_TEXT,
  START_HERE_TEXT,
  lockedToastText,
  startHereName,
  startingAtText,
  MORE_TEXT,
  unitNumberText,
  unitProgressShortText,
  unitProgressText,
  LEVEL_PICKER_TITLE,
  CLOSE_TEXT,
  levelPickerCaption,
} from "./copy";
import { LockIcon } from "./LockIcon";
import { PathNodeItem } from "./PathNode";
import { scrollToCenter, whenScrollSettles } from "./scroll-to-center";

export interface SkillPathViewProps {
  /** Course manifest: levels, unit titles, lesson titles and order. */
  course: Course;
  /** From `computePathNodes(course, completedLessonIds, activeLessonId, startLevel)`. */
  nodes: readonly PathNode[];
  /**
   * `Settings.startLevel`, the same value passed to `computePathNodes` (GAM-011,
   * ADR-013). Earlier levels' playable lessons show as "Open"; when it changes, the path
   * scrolls to the new up-next lesson.
   */
  startLevel?: CefrLevel | null;
  /**
   * "Start here" on a locked level header (GAM-011 AC8–AC10): saves the start level. The
   * view keeps nothing itself: on success the caller passes the new `startLevel` (and
   * nodes), and the view scrolls to, focuses and announces the new up-next lesson. On
   * failure the promise rejects and the caller shows the error toast. Without this prop
   * no "Start here" button is shown.
   */
  onStartHere?: (level: CefrLevel) => Promise<void> | void;
  /**
   * `HeartsView.canStartLesson`. False = 0-hearts gate (AC9, AC10): not-completed lessons
   * open the dialog; completed ones still open (practice, GAM-011 AC15).
   */
  canStartLesson: boolean;
  /** Body of the out-of-hearts dialog: `formatHeartRefill(...)` (GAM-005). */
  heartRefillText?: string | null;
  /**
   * A locked node was activated (AC8). The caller shows `message` as a toast
   * (`useToast().show({ title: message })`). Nothing navigates.
   */
  onLockedLesson: (message: string, lessonId: Slug) => void;
  /** Optional: a lesson link was followed (the link itself navigates, AC7). */
  onNavigate?: (lessonId: Slug) => void;
  className?: string;
}

type ControlRef = RefObject<HTMLAnchorElement | HTMLButtonElement | null>;

/** What every node needs from the path; one stable object so memoised sections bail out. */
interface NodeContext {
  canStartLesson: boolean;
  frontierId: Slug | null;
  frontierRef: ControlRef;
  /** Level whose "Start here" is being saved (its button shows busy). */
  pendingStart: CefrLevel | null;
  onStartHere?: (level: CefrLevel) => void;
  /** Number lessons within their unit and name the unit (courses with levels, GAM-010). */
  unitNumbers: boolean;
  /** GAM-017: the course title before "Unit n" on special courses, else `null`. */
  coursePrefix: string | null;
  onBlockedActivate: (lessonId: Slug, element: HTMLElement) => void;
  onNavigate?: (lessonId: Slug) => void;
  /** The up-next node was unlocked since the path was last shown (DES-004 4.12). */
  frontierJustUnlocked: boolean;
}

/** Height of the sticky Learn top bar (two rows, DES-004) plus a little air. */
const TOP_BAR_OFFSET = 112;

/** Words for a level's state in the picker. */
const LEVEL_STATE_TEXT: Record<PathLevelState, string> = {
  current: "current",
  open: "open",
  completed: "completed",
  locked: "locked",
  coming_soon: COMING_SOON_TEXT.toLowerCase(),
};

/**
 * DES-004 4.12: true when the up-next lesson changed since this course's path was last
 * shown in this tab (a lesson was just finished), so its node pops once. Remembered in
 * `sessionStorage`; the first visit is not "new".
 */
function useJustUnlocked(courseId: Slug, frontierId: Slug | null): boolean {
  const [justUnlocked] = useState(() => {
    if (typeof window === "undefined" || frontierId === null) return false;
    try {
      const seen = window.sessionStorage.getItem(`${FRONTIER_KEY}:${courseId}`);
      return seen !== null && seen !== frontierId;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (frontierId === null) return;
    try {
      window.sessionStorage.setItem(`${FRONTIER_KEY}:${courseId}`, frontierId);
    } catch {
      // Storage unavailable (private mode): no pop, nothing else changes.
    }
  }, [courseId, frontierId]);
  return justUnlocked;
}
const FRONTIER_KEY = "polyglow:path-frontier";

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function openSet(level: CefrLevel | null): ReadonlySet<CefrLevel> {
  return new Set(level === null ? [] : [level]);
}

interface UnitBlockProps {
  section: PathUnitSection;
  /** `<h2>` without levels (GAM-008 layout), `<h3>` under a level header (GAM-010 AC4). */
  headingLevel: 2 | 3;
  idPrefix: string;
  ctx: NodeContext;
}

/**
 * Unit description, clamped to two lines with a "More" disclosure when it is longer
 * (DES-004 4.05). Measured after layout; without overflow there is no button. FU-3: "More"
 * sits at the right end of the eyebrow row (positioned against the banner, which is
 * `relative`), saving a line; in the DOM it still follows the description it expands.
 */
function UnitDescription({
  text,
  onMore,
}: {
  text: string;
  /** Tells the banner whether "More" is shown (its eyebrow keeps clear of it). */
  onMore?: (shown: boolean) => void;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);
  useLayoutEffect(() => {
    onMore?.(clamped && !expanded);
  }, [clamped, expanded, onMore]);
  return (
    <div className="mt-1">
      <p ref={ref} className={cn("text-body text-night-100", !expanded && "line-clamp-2")}>
        {text}
      </p>
      {clamped && !expanded && (
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setExpanded(true)}
          data-testid="unit-more"
          className={cn(
            "absolute top-[0.8125rem] right-5 inline-flex min-h-8 items-center rounded-chip px-1",
            "text-caption font-bold text-on-primary underline underline-offset-2 focus-visible:focus-ring",
            // 44 px hit area around the 32 px control.
            "after:absolute after:-inset-1.5 after:content-['']",
          )}
        >
          {MORE_TEXT}
        </button>
      )}
    </div>
  );
}

/**
 * Unit banner eyebrow: "Unit 1", or on special courses (GAM-017, PD-100) "telc B1 Exam
 * Prep · Unit 1" on the same row. The course part is `aria-hidden` (the heading's name stays
 * "Unit 1: …") and is the only part that truncates; "Unit n" never shrinks, and the row
 * keeps clear of the "More" button at its right end (FU-3).
 */
function UnitEyebrow({
  prefix,
  number,
  withMore,
}: {
  prefix: string | null;
  number: number;
  /** A "More" button sits at the row's right end: keep clear of it (`pe-14`). */
  withMore: boolean;
}) {
  if (!prefix) {
    return <span className="block eyebrow text-night-200">{unitNumberText(number)}</span>;
  }
  // DES-004 design note for GAM-017. The " · " is its own aria-hidden span so the heading's
  // name stays "Unit 1: …" (AC 4); visually it is one label in one style.
  return (
    <span
      className={cn("flex min-w-0 eyebrow text-night-200", withMore && "pe-14")}
      data-testid="unit-eyebrow"
    >
      <span aria-hidden="true" className="min-w-[2ch] truncate" data-testid="unit-eyebrow-course">
        {prefix}
      </span>
      <span aria-hidden="true" className="shrink-0 whitespace-pre">
        {" · "}
      </span>
      <span className="shrink-0 whitespace-pre">{unitNumberText(number)}</span>
    </span>
  );
}

/** One unit: header card, then its nodes (or the empty state, GAM-008 AC15). */
const UnitBlock = memo(function UnitBlock({
  section,
  headingLevel,
  idPrefix,
  ctx,
}: UnitBlockProps) {
  const { unit, lessons, completed, total } = section;
  const headingId = `${idPrefix}-${unit.id}-title`;
  const [hasMore, setHasMore] = useState(false);

  return (
    <section aria-labelledby={headingId} data-unit={unit.id} className="flex flex-col gap-4">
      {/*
        DES-004 4.05: indigo banner, eyebrow "Unit 1" (the level is on the top-bar chip),
        `text-heading` title, a two-line description with "More", a 4 px bar + "0 of 5".
      */}
      <Card
        tone="accent"
        padding="none"
        className="relative flow-root rounded-banner p-5"
        data-path-header=""
      >
        {headingLevel === 2 ? (
          <>
            <p aria-hidden="true">
              <UnitEyebrow prefix={ctx.coursePrefix} number={section.number} withMore={hasMore} />
            </p>
            <h2 id={headingId} className="mt-1 font-display text-heading break-words">
              {unit.title}
            </h2>
          </>
        ) : (
          <h3 id={headingId}>
            <UnitEyebrow prefix={ctx.coursePrefix} number={section.number} withMore={hasMore} />
            <span className="sr-only">:</span>{" "}
            <span className="mt-1 block font-display text-heading break-words">{unit.title}</span>
          </h3>
        )}
        {unit.description && <UnitDescription text={unit.description} onMore={setHasMore} />}
        {total > 0 && (
          <div className="mt-3 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-white/25"
            >
              <span
                className="block h-full rounded-full bg-night-300"
                style={{ width: `${Math.round((completed / total) * 100)}%` }}
              />
            </span>
            <p className="shrink-0 text-caption text-night-100">
              <span aria-hidden="true">{unitProgressShortText(completed, total)}</span>
              <span className="sr-only">{unitProgressText(completed, total)}</span>
            </p>
          </div>
        )}
      </Card>

      {lessons.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Lumi pose="idle" size="md" />
          <p className="font-semibold text-fg">{EMPTY_UNIT_TEXT}</p>
        </div>
      ) : (
        <div className="relative">
          <ol aria-labelledby={headingId} className="relative flex flex-col">
            {lessons.map((entry) => {
              const id = entry.node.lessonId;
              return (
                <PathNodeItem
                  key={id}
                  lessonId={id}
                  number={ctx.unitNumbers ? entry.lessonNumber : entry.courseNumber}
                  unitNumber={ctx.unitNumbers ? entry.unitNumber : null}
                  title={entry.lesson.title}
                  state={pathNodeDisplay(entry.node, ctx.frontierId)}
                  index={entry.pathIndex}
                  canStartLesson={ctx.canStartLesson}
                  controlRef={id === ctx.frontierId ? ctx.frontierRef : undefined}
                  justUnlocked={id === ctx.frontierId && ctx.frontierJustUnlocked}
                  onBlockedActivate={ctx.onBlockedActivate}
                  onNavigate={ctx.onNavigate}
                />
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
});

interface LevelSectionProps {
  section: PathLevelSection;
  expanded: boolean;
  /**
   * DES-004 4.03: the open current level shows no header card (the top-bar level chip
   * names it and opens the level picker); its `<h2>` stays for screen readers.
   */
  headerHidden?: boolean;
  onToggle: (level: CefrLevel) => void;
  idPrefix: string;
  ctx: NodeContext;
}

/**
 * A CEFR level with content (GAM-010 AC3, AC6, AC7): the `<h2>` holds a disclosure button
 * with `aria-expanded`. Collapsed, the panel is empty: no unit headers and no lesson nodes
 * in the DOM.
 */
const LevelSection = memo(function LevelSection({
  section,
  expanded,
  headerHidden = false,
  onToggle,
  idPrefix,
  ctx,
}: LevelSectionProps) {
  const level = section.level!;
  const headingId = `${idPrefix}-level-${level.level}`;
  const panelId = `${headingId}-panel`;
  const locked = isLevelFullyLocked(section);
  const startHere = locked && ctx.onStartHere ? ctx.onStartHere : null;
  const starting = ctx.pendingStart === level.level;

  return (
    <section
      aria-labelledby={headingId}
      data-level={level.level}
      data-level-state={section.state}
      data-expanded={expanded ? "true" : "false"}
      className="flex flex-col gap-6"
    >
      {headerHidden ? (
        <h2 id={headingId} className="sr-only">
          {level.title}, {unitProgressText(section.completed, section.total)}
        </h2>
      ) : (
        <div className="flex flex-wrap items-center gap-2" data-path-header="">
          <h2 id={headingId} className="min-w-0 flex-[1_1_14rem]">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => onToggle(level.level)}
              className={cn(
                "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-card px-4 py-3",
                "border-2 border-border bg-surface text-left text-fg shadow-3d-card",
                "hover:border-primary-ring active:translate-y-0.5 active:shadow-3d-card-pressed",
                "focus-visible:focus-ring motion-safe:transition-[border-color,box-shadow,transform]",
              )}
            >
              {/*
              DOM order title, then progress (the name "A1 · Beginner, 1 of 6 lessons
              completed"); shown reversed, the progress as the eyebrow (GAM-012 AC5).
            */}
              <span className="flex min-w-0 flex-1 flex-col-reverse">
                <span className="font-display text-xl leading-tight font-extrabold break-words">
                  {level.title}
                </span>
                <span className="sr-only">,</span>{" "}
                <span className="eyebrow text-primary-fg">
                  {unitProgressText(section.completed, section.total)}
                </span>
              </span>
              {locked && <LockIcon size={22} className="shrink-0 text-fg-muted" />}
              <ChevronIcon
                className={cn(
                  "shrink-0 text-primary motion-safe:transition-transform",
                  expanded && "rotate-180",
                )}
              />
            </button>
          </h2>
          {startHere && (
            // GAM-011 AC8: outside the heading's disclosure button (no nested controls). The
            // name starts with the visible text (WCAG 2.5.3).
            <Button
              variant="secondary"
              size="lg"
              aria-label={startHereName(level)}
              loading={starting}
              loadingLabel={startHereName(level)}
              className="shrink-0"
              onClick={() => startHere(level.level)}
            >
              {START_HERE_TEXT}
            </Button>
          )}
        </div>
      )}
      <div id={panelId} className={expanded ? "flex flex-col gap-8" : "hidden"}>
        {expanded && (
          <>
            {/* GAM-017 design decision: a headerless (current) level's description lives in
                the level sheet, not above its first banner. */}
            {level.description && !headerHidden && (
              <p className="px-1 text-fg-muted">{level.description}</p>
            )}
            {section.units.map((unit) => (
              <UnitBlock
                key={unit.unit.id}
                section={unit}
                headingLevel={3}
                idPrefix={idPrefix}
                ctx={ctx}
              />
            ))}
          </>
        )}
      </div>
    </section>
  );
});

/** Decorative empty heart in a rose tint (GAM-012 AC12). */
function OutOfHeartsBadge() {
  return (
    <span
      data-testid="out-of-hearts-badge"
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-tint"
    >
      <HeartIcon filled={false} size="md" className="text-heart" />
    </span>
  );
}

interface ComingSoonLevelProps {
  section: PathLevelSection;
  idPrefix: string;
  withLumi: boolean;
}

/** A declared level without units (GAM-010 AC3, AC6): muted row, no button, no nodes. */
function ComingSoonLevel({ section, idPrefix, withLumi }: ComingSoonLevelProps) {
  const level = section.level!;
  const headingId = `${idPrefix}-level-${level.level}`;
  return (
    <section
      aria-labelledby={headingId}
      data-level={level.level}
      data-level-state="coming_soon"
      className="flex min-h-12 items-center gap-3 rounded-card border-2 border-border bg-surface px-4 py-3"
    >
      {withLumi && <Lumi pose="idle" size="sm" />}
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
        <h2 id={headingId} className="font-display text-lg font-bold wrap-anywhere text-fg">
          {level.title}
        </h2>
        <p className="eyebrow text-fg-muted">{COMING_SOON_TEXT}</p>
      </div>
    </section>
  );
}

/**
 * Presentational skill path (GAM-008 AC4–AC12, AC15–AC17; GAM-010), fed by `PathNode[]`
 * and callbacks; it reads no store and no data. The `SkillPath` container (with
 * `useUserProgress` / `useHearts`) and the Learn route (PLT-009) compose it.
 *
 * Courses with CEFR levels show a collapsible section per level (only the current one
 * open), unit headers with "Unit N" and lessons numbered within their unit. Courses
 * without levels (en-es) keep the GAM-008 layout: unit `<h2>`s and global lesson numbers.
 */
export function SkillPathView({
  course,
  nodes,
  startLevel = null,
  onStartHere,
  canStartLesson,
  heartRefillText,
  onLockedLesson,
  onNavigate,
  className,
}: SkillPathViewProps) {
  const baseId = useId();
  // One `computePathNodes` result, sliced into levels and units (no per-level compute).
  const sections = useMemo(
    () => buildPathSections(course, nodes, startLevel),
    [course, nodes, startLevel],
  );
  const unitNumbers = course.levels !== undefined;
  const coursePrefix = courseEyebrowPrefix(course);
  const startIndex = startLessonIndex(course, startLevel);
  const frontierId = findFrontier(nodes, startIndex)?.lessonId ?? null;
  const frontierRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [outOfHeartsOpen, setOutOfHeartsOpen] = useState(false);
  const frontierJustUnlocked = useJustUnlocked(course.id, frontierId);

  // AC6/AC9: the current level opens. When it changes (the last lesson of a level was
  // finished), the learner's toggles reset: the old level collapses, the new one opens.
  const anchor = defaultExpandedLevel(sections);
  const [expansion, setExpansion] = useState(() => ({ anchor, open: openSet(anchor) }));
  const open = expansion.anchor === anchor ? expansion.open : openSet(anchor);
  const toggleLevel = useCallback(
    (level: CefrLevel) =>
      setExpansion((prev) => {
        const next = new Set(prev.anchor === anchor ? prev.open : openSet(anchor));
        if (next.has(level)) next.delete(level);
        else next.add(level);
        return { anchor, open: next };
      }),
    [anchor],
  );

  // GAM-011 AC9: the level whose "Start here" is being saved, and the polite
  // announcement once the path moved there.
  const [pendingStart, setPendingStart] = useState<CefrLevel | null>(null);
  const requestedStart = useRef<CefrLevel | null>(null);
  // Written on the DOM node (not state), like `data-auto-scroll`: no effect-driven render.
  const announcementRef = useRef<HTMLParagraphElement>(null);

  // AC11: bring the next lesson into view on the first render, and again when the start
  // level changes (GAM-011: the frontier moved), but not on other updates (a finished
  // lesson). After this view's own "Start here", focus moves to the new up-next lesson
  // and it is announced (GAM-011 AC9).
  // FIX-002: by scroll position, not `scrollIntoView`, so the Tab order still starts at
  // the top of the page (skip link, top bar).
  // FIX-006: `data-auto-scroll="settled"` on the root once that scroll is over (or there
  // was none), a deterministic signal for e2e layout measurements. Set on the DOM node,
  // not via state, so it costs no re-render.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (root) root.dataset.autoScroll = "pending";
    const settle = () => {
      if (root) root.dataset.autoScroll = "settled";
    };
    const target = frontierRef.current;
    if (requestedStart.current !== null && requestedStart.current === startLevel) {
      requestedStart.current = null;
      target?.focus({ preventScroll: true });
      const level = course.levels?.find((l) => l.level === startLevel);
      if (level && announcementRef.current) {
        announcementRef.current.textContent = startingAtText(level);
      }
    }
    // FIX-009: centred below the sticky top bar, and no level or unit header card left
    // half under it.
    const headers = root ? Array.from(root.querySelectorAll("[data-path-header]")) : [];
    const scroll = target
      ? scrollToCenter(target, prefersReducedMotion() ? "auto" : "smooth", {
          headers,
          // DES-004 4.11: a node already in view (new learner) keeps the page at the top.
          onlyIfHidden: true,
        })
      : null;
    if (!scroll) {
      settle();
      return;
    }
    return whenScrollSettles(scroll, settle);
    // Only the start level re-runs it; `course` is read for the announcement only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startLevel]);

  // Latest values for the stable node callback, so memoised nodes don't re-render when
  // only the data around them changes.
  const latest = useRef({
    nodes,
    sections,
    canStartLesson,
    onLockedLesson,
    unitNumbers,
    startIndex,
    onStartHere,
  });
  useLayoutEffect(() => {
    latest.current = {
      nodes,
      sections,
      canStartLesson,
      onLockedLesson,
      unitNumbers,
      startIndex,
      onStartHere,
    };
  });

  const startHere = useCallback((level: CefrLevel) => {
    const save = latest.current.onStartHere;
    if (!save) return;
    requestedStart.current = level;
    if (announcementRef.current) announcementRef.current.textContent = "";
    setPendingStart(level);
    void Promise.resolve()
      .then(() => save(level))
      .catch(() => {
        // The caller shows the error toast (AC10); the path stays as it was.
        if (requestedStart.current === level) requestedStart.current = null;
      })
      .finally(() => setPendingStart((current) => (current === level ? null : current)));
  }, []);
  const hasStartHere = onStartHere !== undefined;

  const onBlockedActivate = useCallback((lessonId: Slug, element: HTMLElement) => {
    const current = latest.current;
    const node = current.nodes.find((n) => n.lessonId === lessonId);
    if (!node) return;
    const outcome = resolvePathActivation(
      node,
      current.nodes,
      current.canStartLesson,
      current.startIndex,
    );
    if (outcome.kind === "locked") {
      const entry =
        outcome.unlockLessonId === null
          ? null
          : findPathLesson(current.sections, outcome.unlockLessonId);
      const message = !entry
        ? lockedToastText(null)
        : current.unitNumbers
          ? lockedToastText(entry.lessonNumber, entry.unitNumber)
          : lockedToastText(entry.courseNumber);
      current.onLockedLesson(message, outcome.lessonId);
    } else {
      // `out_of_hearts`. (`open` never reaches here: navigable nodes are links.)
      returnFocusRef.current = element;
      setOutOfHeartsOpen(true);
    }
  }, []);

  const ctx = useMemo<NodeContext>(
    () => ({
      canStartLesson,
      frontierId,
      frontierRef,
      pendingStart,
      onStartHere: hasStartHere ? startHere : undefined,
      unitNumbers,
      coursePrefix,
      onBlockedActivate,
      onNavigate,
      frontierJustUnlocked,
    }),
    [
      frontierJustUnlocked,
      canStartLesson,
      frontierId,
      pendingStart,
      hasStartHere,
      startHere,
      unitNumbers,
      coursePrefix,
      onBlockedActivate,
      onNavigate,
    ],
  );

  // DES-004 4.03: the top-bar level chip asks for the level picker (a window event, so
  // the two features stay decoupled).
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerReturnRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!course.levels) return;
    function onPicker(event: Event) {
      const detail = (event as CustomEvent<LevelPickerEventDetail>).detail;
      if (detail?.courseId && detail.courseId !== course.id) return;
      pickerReturnRef.current = detail?.trigger ?? null;
      setPickerOpen(true);
    }
    window.addEventListener(LEVEL_PICKER_EVENT, onPicker);
    return () => window.removeEventListener(LEVEL_PICKER_EVENT, onPicker);
  }, [course.id, course.levels]);

  const chooseLevel = useCallback(
    (level: CefrLevel) => {
      setExpansion({ anchor, open: openSet(level) });
      setPickerOpen(false);
      // After the dialog has closed and the level has rendered: bring it to the top,
      // below the sticky top bar.
      requestAnimationFrame(() => {
        const target = rootRef.current?.querySelector<HTMLElement>(`[data-level="${level}"]`);
        if (!target) return;
        const top = target.getBoundingClientRect().top + window.scrollY - TOP_BAR_OFFSET;
        window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    },
    [anchor],
  );

  // GAM-011 AC17 (PD-065): the dialog suggests practice only with a completed lesson.
  const canPractise =
    !GAME_CONFIG.practiceCostsHearts && nodes.some((node) => node.state === "completed");

  const firstComingSoon = sections.find((s) => s.state === "coming_soon");

  return (
    <div
      ref={rootRef}
      data-auto-scroll="pending"
      className={cn(
        "mx-auto flex w-full max-w-md flex-col gap-8 overflow-x-hidden px-4 pt-4",
        // AC16: the last node clears the bottom navigation.
        "pb-[calc(env(safe-area-inset-bottom)+7rem)]",
        className,
      )}
    >
      {sections.map((section) => {
        if (section.level === null) {
          // Course without levels (en-es): one implicit section, GAM-008 layout.
          return section.units.map((unit) => (
            <UnitBlock
              key={unit.unit.id}
              section={unit}
              headingLevel={2}
              idPrefix={baseId}
              ctx={ctx}
            />
          ));
        }
        if (section.state === "coming_soon") {
          return (
            <ComingSoonLevel
              key={section.level.level}
              section={section}
              idPrefix={baseId}
              withLumi={section === firstComingSoon}
            />
          );
        }
        return (
          <LevelSection
            key={section.level.level}
            section={section}
            expanded={open.has(section.level.level)}
            headerHidden={section.level.level === anchor && open.has(anchor)}
            onToggle={toggleLevel}
            idPrefix={baseId}
            ctx={ctx}
          />
        );
      })}

      {/* GAM-011 AC9: "Starting at A2 Elementary." after "Start here". */}
      <p
        ref={announcementRef}
        aria-live="polite"
        className="sr-only"
        data-testid="path-announcement"
      />

      {course.levels && (
        <Dialog
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title={LEVEL_PICKER_TITLE}
          returnFocusRef={pickerReturnRef}
          actions={
            // PD-099: a visible Close; keeps the level and returns focus to the chip.
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              className="min-h-11"
              onClick={() => setPickerOpen(false)}
            >
              {CLOSE_TEXT}
            </Button>
          }
        >
          <ul className="flex flex-col gap-2" data-testid="level-picker">
            {sections.map((section) => {
              if (!section.level) return null;
              const lvl = section.level;
              const comingSoon = section.state === "coming_soon";
              const stateText = LEVEL_STATE_TEXT[section.state];
              const isOpen = open.has(lvl.level);
              return (
                // The card is the <li>; the button covers it (stretched with `after:`), and
                // the level description sits under it outside the button, so the button's
                // name and visible text stay "A1 · Beginner, 0 of 60 …" (WCAG 2.5.3) and the
                // description is read as its description (GAM-017 design decision).
                <li
                  key={lvl.level}
                  className={cn(
                    "relative flex min-h-14 flex-col justify-center rounded-card border-2 px-4 py-2.5",
                    "has-[:focus-visible]:focus-ring",
                    isOpen
                      ? "border-primary bg-primary-tint"
                      : comingSoon
                        ? "border-border bg-surface"
                        : "border-border bg-surface hover:border-primary-ring",
                  )}
                >
                  <button
                    type="button"
                    disabled={comingSoon}
                    aria-current={isOpen ? "true" : undefined}
                    aria-describedby={
                      lvl.description ? `${baseId}-picker-${lvl.level}-desc` : undefined
                    }
                    onClick={() => chooseLevel(lvl.level)}
                    className={cn(
                      "flex w-full items-center gap-3 text-left focus-visible:outline-none",
                      "after:absolute after:inset-0 after:rounded-card after:content-['']",
                      "disabled:cursor-not-allowed",
                    )}
                  >
                    {/* Name = the visible text (WCAG 2.5.3): "A1 · Beginner, 0 of 60 · current". */}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-body-lg font-bold wrap-break-word hyphens-auto text-fg">
                        {lvl.title}
                      </span>
                      <span className="sr-only">,</span>{" "}
                      <span className="text-caption text-fg-muted">
                        {comingSoon
                          ? COMING_SOON_TEXT
                          : levelPickerCaption(section.completed, section.total, stateText)}
                      </span>
                    </span>
                    {section.state === "locked" && (
                      <LockIcon size={20} className="shrink-0 text-fg-muted" />
                    )}
                  </button>
                  {lvl.description && (
                    <p
                      id={`${baseId}-picker-${lvl.level}-desc`}
                      className="mt-0.5 line-clamp-2 text-caption text-fg-muted"
                    >
                      {lvl.description}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Dialog>
      )}

      {/* GAM-012 AC12: restyled (heart badge, display title, primary Button); same copy. */}
      <Dialog
        open={outOfHeartsOpen}
        onClose={() => setOutOfHeartsOpen(false)}
        title={
          <span className="flex items-center gap-3">
            <OutOfHeartsBadge />
            {OUT_OF_HEARTS_TITLE}
          </span>
        }
        description={
          <>
            {heartRefillText || OUT_OF_HEARTS_FALLBACK}
            {canPractise && (
              <>
                {" "}
                <span className="mt-2 block">{PRACTISE_TO_EARN_TEXT}</span>
              </>
            )}
          </>
        }
        returnFocusRef={returnFocusRef}
        actions={
          <Button variant="primary" size="lg" fullWidth onClick={() => setOutOfHeartsOpen(false)}>
            {OK_TEXT}
          </Button>
        }
      />
    </div>
  );
}

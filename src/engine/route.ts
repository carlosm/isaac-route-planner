/**
 * Route engine: crosses the route (route.json) with the save's progress and with the
 * steps ticked by hand. Fixed rules, no AI.
 *
 * Step status:
 *   - done     → the save has all its rewards (or the challenge), or it was ticked by hand
 *   - partial  → the save has some of its rewards
 *   - pending  → nothing yet
 *   - manual   → the save cannot tell (e.g. the final step); only the checkbox counts
 * A step that is not done is "blocked" if its character is still locked
 * (the infographic says: if a character is locked, keep going down the list and come back).
 */
import { CHARACTERS } from '../data/characters.ts';
import type { RouteData, RouteSection, RouteStep, SidePanel } from '../data/route.ts';
import { withUnlocked, type MarkLevel, type ProgressSnapshot } from '../parser/progress.ts';

export type StepStatus = 'done' | 'partial' | 'pending' | 'manual';

export interface StepState {
  step: RouteStep;
  status: StepStatus;
  /** True if the save confirms it (ignoring the manual checkbox). */
  autoDone: boolean;
  manualDone: boolean;
  /** Character that has to be unlocked first, if any. */
  blockedBy: string | null;
  rewardDone: boolean[];
  /** Each boss's status from the character's marks (null = no mark for it). */
  bossDone: (boolean | null)[];
  /** Each boss's mark level (0 none, 1 Normal, 2 Hard; null = no mark). Hard is what 100% needs. */
  bossLevel: (MarkLevel | null)[];
}

export interface SideState {
  panel: SidePanel;
  itemDone: (boolean | null)[];
  done: number;
  total: number;
}

export interface SectionState {
  section: RouteSection;
  steps: StepState[];
  side: SideState[];
  done: number;
  total: number;
}

export interface RouteState {
  sections: SectionState[];
  done: number;
  total: number;
  /** Recommended next steps: the first ones not done and not blocked, in order. */
  next: StepState[];
  /** Steps skipped because their character is still locked (the first ones). */
  blocked: StepState[];
}

export function evaluateRoute(
  route: RouteData,
  snapshot: ProgressSnapshot,
  manual: ReadonlySet<number> = new Set(),
  nextCount = 3,
): RouteState {
  const unlocked = new Set(snapshot.achievements.unlocked);
  const challenges = new Set(snapshot.challenges.completed);
  // Ticked steps count as unlocked for "blocked" checks (e.g. ticking "unlock Azazel" unblocks Azazel's steps).
  const effective = withUnlocked(snapshot, unlockedByTicks(route, manual));
  const effectiveUnlocked = new Set(effective.achievements.unlocked);

  const sections = route.sections.map((section): SectionState => {
    const steps = section.steps.map((step) => evaluateStep(step, snapshot, effective, unlocked, challenges, manual));
    const side = section.side
      .filter((panel) => !panel.onlyVersion || panel.onlyVersion === snapshot.gameVersion)
      .map((panel): SideState => {
        const itemDone = panel.items.map((item) =>
          item.achievements.length ? item.achievements.every((a) => effectiveUnlocked.has(a)) : null,
        );
        const checkable = itemDone.filter((d) => d !== null);
        return { panel, itemDone, done: checkable.filter(Boolean).length, total: checkable.length };
      });
    return {
      section,
      steps,
      side,
      done: steps.filter((s) => s.status === 'done').length,
      total: steps.length,
    };
  });

  const all = sections.flatMap((s) => s.steps);
  const open = all.filter((s) => s.status !== 'done');
  return {
    sections,
    done: all.length - open.length,
    total: all.length,
    next: open.filter((s) => !s.blockedBy).slice(0, nextCount),
    blocked: open.filter((s) => s.blockedBy).slice(0, nextCount),
  };
}

/** Achievements granted by the steps ticked by hand (their rewards). */
export function unlockedByTicks(route: RouteData, manual: ReadonlySet<number>): number[] {
  if (manual.size === 0) return [];
  return route.sections
    .flatMap((s) => s.steps)
    .filter((s) => manual.has(s.n))
    .flatMap((s) => s.rewards.flatMap((r) => r.achievements));
}

function evaluateStep(
  step: RouteStep,
  snapshot: ProgressSnapshot,
  effective: ProgressSnapshot,
  unlocked: ReadonlySet<number>,
  challenges: ReadonlySet<number>,
  manual: ReadonlySet<number>,
): StepState {
  const rewardDone = step.rewards.map((r) => r.achievements.length > 0 && r.achievements.every((a) => unlocked.has(a)));
  const checkable = step.rewards.filter((r) => r.achievements.length > 0);
  const doneCount = step.rewards.filter((r, i) => r.achievements.length > 0 && rewardDone[i]).length;

  const progress = step.character !== null ? snapshot.characters[step.character] : undefined;
  const bossLevel = step.bosses.map((b) => (b.mark && progress ? (progress.marks[b.mark] ?? 0) : null));
  const bossDone = step.bosses.map((b, i) => (bossLevel[i] === null ? null : bossLevel[i]! >= b.minLevel));

  let auto: StepStatus;
  if (step.challenge !== null && challenges.has(step.challenge)) auto = 'done';
  else if (step.progressOf.length > 0 && step.progressOf.every((a) => unlocked.has(a))) auto = 'done';
  else if (checkable.length > 0) auto = doneCount === checkable.length ? 'done' : doneCount > 0 ? 'partial' : 'pending';
  else if (bossDone.some((d) => d !== null)) {
    // "Progress" steps with no reward of their own: look at the marks.
    const known = bossDone.filter((d) => d !== null);
    auto = known.every(Boolean) ? 'done' : known.some(Boolean) ? 'partial' : 'pending';
  } else auto = 'manual';

  const manualDone = manual.has(step.n);
  const autoDone = auto === 'done';
  const status: StepStatus = autoDone || manualDone ? 'done' : auto;

  let blockedBy: string | null = null;
  // A step ticked by hand is done even if the uploaded save still shows the character as locked.
  const effectiveProgress = step.character !== null ? effective.characters[step.character] : undefined;
  if (status !== 'done' && effectiveProgress && !effectiveProgress.unlocked) blockedBy = CHARACTERS[step.character!]!.name;

  return { step, status, autoDone, manualDone, blockedBy, rewardDone, bossDone, bossLevel };
}

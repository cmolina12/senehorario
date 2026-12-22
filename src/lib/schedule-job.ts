// One schedule generation, start to finish, as plain data in and out so it
// can run in a Web Worker (see schedule.worker.ts) or, as a fallback, on the
// page itself.

import { sectionsMismatch } from "./companions";
import { PICK_MODES } from "./highlights";
import { sortSchedules, type SortMode } from "./preferences";
import { findBestSchedules } from "./schedule-search";
import { explainNoSchedules, mergeHalfSemesterPairs, type NoScheduleReason } from "./scheduler";
import { sectionKey, type ScheduledSection, type SelectedMeta } from "./types";

export interface ScheduleJob {
  /** Candidate sections per slot (a course or an "elige uno" group). */
  candidates: ScheduledSection[][];
  meta: SelectedMeta;
  mode: SortMode;
  budgetMs: number;
}

export interface ScheduleJobResult {
  /** Each option as [slot, index into that slot's candidates] pairs, best first. */
  options: [number, number][][];
  /** The search finished, so these are the best options there are. */
  complete: boolean;
  /** More valid options exist, or may exist, than the ones returned. */
  more: boolean;
  /** Why there are no options, when there are none. */
  reason: NoScheduleReason | null;
}

/** Share of the budget each criterion gets to look for its best option. */
const WINNER_BUDGET = 0.1;

/**
 * The best option of each criterion (see weekPicks) among all the combinations. The kept
 * options only cover the chosen order, so the latest start of all may not be
 * there. Options with a full section count only when there are no others.
 */
function findWinners(
  candidates: ScheduledSection[][],
  incompatible: (a: ScheduledSection, b: ScheduledSection) => boolean,
  budgetMs: number,
) {
  const open = candidates.map((list) => list.filter((s) => s.availableSeats > 0));
  const best = (pool: ScheduledSection[][]) =>
    PICK_MODES.flatMap((mode) => findBestSchedules(pool, { mode, limit: 1, incompatible, budgetMs }).schedules);
  const winners = best(open);
  return winners.length > 0 ? winners : best(candidates);
}

export function runScheduleJob({ candidates, meta, mode, budgetMs }: ScheduleJob): ScheduleJobResult {
  // A companion section only goes with its own main section (ECON2107 A with ECON2107C A1–A3).
  const incompatible = (a: ScheduledSection, b: ScheduledSection) => sectionsMismatch(a, b, meta);
  const deadline = performance.now() + budgetMs;
  const { schedules, complete, more } = findBestSchedules(candidates, { mode, incompatible, budgetMs });
  const winners = more && schedules.length > 0 ? findWinners(candidates, incompatible, budgetMs * WINNER_BUDGET) : [];
  const signature = (option: ScheduledSection[]) => option.map(sectionKey).join();
  const all = new Map([...schedules, ...winners].map((option) => [signature(option), option]));
  // Merging 8A/8B pairs changes an option's stats, so sort again after it.
  const sorted = sortSchedules(mergeHalfSemesterPairs([...all.values()]), mode);

  const position = new Map<ScheduledSection, [number, number]>();
  candidates.forEach((list, slot) => list.forEach((section, i) => position.set(section, [slot, i])));
  return {
    options: sorted.map((option) => option.map((section) => position.get(section)!)),
    complete,
    more,
    reason: complete && sorted.length === 0 && candidates.length > 0
      ? explainNoSchedules(candidates, incompatible, () => performance.now() >= deadline)
      : null,
  };
}

/** The options of a job result, made of the page's own candidate objects. */
export function optionsOf(result: ScheduleJobResult, candidates: ScheduledSection[][]): ScheduledSection[][] {
  return result.options.map((option) => option.map(([slot, i]) => candidates[slot][i]));
}

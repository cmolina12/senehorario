// Schedule preferences: how to order the generated options, which hours and
// days to keep free, and blocked time (work, lunch, sports…).

import { meetingsOverlap, toMinutes } from "./scheduler";
import { hasNoTime, type DayOfWeek, type Meeting, type Section } from "./types";

export type SortMode = "default" | "fewestGaps" | "fewestDays" | "lateStart" | "earlyEnd" | "mostSeats";

export const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "default", label: "Recomendado" },
  { value: "fewestGaps", label: "Menos huecos" },
  { value: "fewestDays", label: "Menos días" },
  { value: "lateStart", label: "Empezar más tarde" },
  { value: "earlyEnd", label: "Terminar más temprano" },
  { value: "mostSeats", label: "Más cupos libres" },
];

export interface TimeBlock {
  id: string;
  day: DayOfWeek;
  start: string; // "HH:mm"
  end: string;
  label?: string;
}

export interface Preferences {
  sort: SortMode;
  /** No classes starting before this time ("HH:mm"), or null. */
  earliestStart: string | null;
  /** No classes ending after this time ("HH:mm"), or null. */
  latestEnd: string | null;
  freeDays: DayOfWeek[];
  blocks: TimeBlock[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  sort: "default",
  earliestStart: null,
  latestEnd: null,
  freeDays: [],
  blocks: [],
};

/** Number of active filters (sorting doesn't count), for the button badge. */
export function activeFilterCount(p: Preferences): number {
  return (p.earliestStart ? 1 : 0) + (p.latestEnd ? 1 : 0) + p.freeDays.length + p.blocks.length;
}

/** Why a section is excluded by the preferences, or null if it's allowed. */
export function sectionConflict(section: Section, p: Preferences): string | null {
  for (const m of [...section.meetings, ...(section.sessions ?? [])]) {
    if (p.freeDays.includes(m.day)) return "día libre";
    if (p.earliestStart && toMinutes(m.start) < toMinutes(p.earliestStart)) return "hora de inicio";
    if (p.latestEnd && toMinutes(m.end) > toMinutes(p.latestEnd)) return "hora de salida";
    for (const b of p.blocks) {
      if (meetingsOverlap(m, { day: b.day, start: b.start, end: b.end, location: "" })) return "bloque";
    }
  }
  return null;
}

/** Measured over the regular week: one-off sessions and short rotations don't count. */
export interface ScheduleStats {
  unknownTimes: number;
  /** Distinct days with classes. */
  days: number;
  /** Every day with classes in some week of the semester. */
  weekDays: DayOfWeek[];
  /** Minutes of free time between classes, summed over the week (short walks between classes don't count). */
  gapMinutes: number;
  /** Earliest class start of the week (minutes). */
  earliestStart: number;
  /** Latest class end of the week (minutes). */
  latestEnd: number;
  /** Average first-class start across days with classes (minutes). */
  avgStart: number;
  /** Average last-class end across days with classes (minutes). */
  avgEnd: number;
  /** Free seats in the option's fullest section: the one most likely to fill up first. */
  minSeats: number;
  /** Free seats across all its sections. */
  totalSeats: number;
  /** "Recomendado" minutes of hassle of its worse week, before seats. */
  hassle: number;
  /** In that week: days with a single class, with a class before 7:00, ending after 18:20, and with no time for lunch. */
  singleClassDays: number;
  earlyDays: number;
  lateDays: number;
  lunchlessDays: number;
}

/**
 * Meetings that run for less than this many days (a two-week rotation, an
 * intensive block) aren't part of the regular week, like one-off sessions,
 * unless the whole option is that short (intersemestral courses).
 */
const MIN_WEEKLY_SPAN_DAYS = 28;

// Options share their meeting objects, so each span is parsed once.
const spans = new WeakMap<Meeting, number>();
function spanDays(m: Meeting): number {
  let span = spans.get(m);
  if (span === undefined) {
    span = m.startDate && m.endDate ? (Date.parse(m.endDate) - Date.parse(m.startDate)) / 86_400_000 : Infinity;
    spans.set(m, span);
  }
  return span;
}

/** Breaks this short are the walk to the next class, not a gap. */
const PASSING_MINUTES = 15;

// "Recomendado" weights, in minutes of hassle per week. Designed with the
// reasoning in the PR: a day on campus is mostly its commute, a day with a
// single class wastes that commute, 6:30 classes are dreaded, and the first
// 45 minutes of a gap are wasted while the rest can be used for lunch or study.
const WEIGHTS = {
  day: 150,
  singleClassDay: 90,
  earlyDay: 90,
  lateDay: 40,
  lunchlessDay: 45,
  lowSeats: 60,
};
const GAP_KNEE = 45;
const GAP_LONG_RATE = 0.4;
const EARLY_BEFORE = 7 * 60;
const LATE_AFTER = 18 * 60 + 20;
const LUNCH = [12 * 60, 14 * 60] as const;
const LUNCH_MINUTES = 45;

/** Cost of one gap: wasted in full for the first 45 minutes, then partly usable. */
export function gapCost(gap: number): number {
  if (gap <= PASSING_MINUTES) return 0;
  return Math.min(gap, GAP_KNEE) + GAP_LONG_RATE * Math.max(0, gap - GAP_KNEE);
}

/** Days, gaps, first/last class times and the "Recomendado" hassle of one kind of week. */
function weekStats(sections: Section[], isRegular: (m: Meeting) => boolean) {
  const byDay = new Map<DayOfWeek, [number, number][]>();
  for (const s of sections) {
    for (const m of s.meetings) {
      if (!isRegular(m)) continue;
      const list = byDay.get(m.day);
      if (list) list.push([toMinutes(m.start), toMinutes(m.end)]);
      else byDay.set(m.day, [[toMinutes(m.start), toMinutes(m.end)]]);
    }
  }

  let gapMinutes = 0;
  let gapHassle = 0;
  let singleClassDays = 0;
  let earlyDays = 0;
  let lateDays = 0;
  let lunchlessDays = 0;
  const starts: number[] = [];
  const ends: number[] = [];
  for (const intervals of byDay.values()) {
    intervals.sort((a, b) => a[0] - b[0]);
    starts.push(intervals[0][0]);
    // Merge overlaps (the catalog sometimes lists a meeting twice) into blocks.
    const free: [number, number][] = [[0, intervals[0][0]]];
    let blocks = 1;
    let curEnd = intervals[0][1];
    for (let k = 1; k < intervals.length; k++) {
      const [s, e] = intervals[k];
      if (s > curEnd) {
        blocks++;
        free.push([curEnd, s]);
        if (s - curEnd > PASSING_MINUTES) gapMinutes += s - curEnd;
        gapHassle += gapCost(s - curEnd);
      }
      curEnd = Math.max(curEnd, e);
    }
    ends.push(curEnd);
    free.push([curEnd, 24 * 60]);
    if (blocks === 1) singleClassDays++;
    if (intervals[0][0] < EARLY_BEFORE) earlyDays++;
    if (curEnd > LATE_AFTER) lateDays++;
    // Lunch is fine if some free stretch of 45+ minutes overlaps 12:00–14:00,
    // counting before the first class and after the last.
    if (!free.some(([a, b]) => b - a >= LUNCH_MINUTES && a < LUNCH[1] && b > LUNCH[0])) lunchlessDays++;
  }
  const days = byDay.size;
  const hassle =
    WEIGHTS.day * days +
    WEIGHTS.singleClassDay * singleClassDays +
    gapHassle +
    WEIGHTS.earlyDay * earlyDays +
    WEIGHTS.lateDay * lateDays +
    WEIGHTS.lunchlessDay * lunchlessDays;
  return { days, dayList: [...byDay.keys()], gapMinutes, starts, ends, hassle, singleClassDays, earlyDays, lateDays, lunchlessDays };
}

/**
 * Stats of an option's regular week. With half-semester sections, the 8A and
 * 8B weeks are measured apart (they never meet) and the busier one counts.
 */
export function scheduleStats(sections: Section[]): ScheduleStats {
  let longest = 0;
  for (const s of sections) for (const m of s.meetings) if (Number.isFinite(spanDays(m))) longest = Math.max(longest, spanDays(m));
  const isRegular = (m: Meeting) => {
    const span = spanDays(m); // Infinity for older saved plans without dates
    return span >= MIN_WEEKLY_SPAN_DAYS || span * 2 >= longest;
  };
  const hasHalves = sections.some((s) => s.ptrm === "8A" || s.ptrm === "8B");
  const weeks = (
    hasHalves
      ? [sections.filter((s) => s.ptrm !== "8B"), sections.filter((s) => s.ptrm !== "8A")]
      : [sections]
  ).map((week) => weekStats(week, isRegular));
  const starts = weeks.flatMap((w) => w.starts);
  const ends = weeks.flatMap((w) => w.ends);

  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const worst = weeks.reduce((a, b) => (b.hassle > a.hassle ? b : a));
  return {
    unknownTimes: sections.filter(hasNoTime).length,
    days: Math.max(...weeks.map((w) => w.days)),
    weekDays: [...new Set(weeks.flatMap((w) => w.dayList))],
    gapMinutes: Math.max(...weeks.map((w) => w.gapMinutes)),
    earliestStart: starts.length ? Math.min(...starts) : 0,
    latestEnd: ends.length ? Math.max(...ends) : 0,
    avgStart: avg(starts),
    avgEnd: avg(ends),
    minSeats: sections.length ? Math.min(...sections.map((s) => s.availableSeats)) : 0,
    totalSeats: sections.reduce((sum, s) => sum + s.availableSeats, 0),
    hassle: Math.round(worst.hassle),
    singleClassDays: worst.singleClassDays,
    earlyDays: worst.earlyDays,
    lateDays: worst.lateDays,
    lunchlessDays: worst.lunchlessDays,
  };
}

/**
 * "Recomendado" score: minutes of hassle in the option's worse week (days on
 * campus, single-class days, gaps, 6:30 classes, late finishes, no time for
 * lunch), plus a little for a section with 1–3 seats left. Lower is better.
 */
export function recommendedScore(s: ScheduleStats): number {
  return s.hassle + (s.minSeats >= 1 && s.minSeats <= 3 ? WEIGHTS.lowSeats : 0);
}

const STATS_ORDER: Record<SortMode, (a: ScheduleStats, b: ScheduleStats) => number> = {
  // A full section can't be enrolled as it stands, so those options go last.
  default: (a, b) =>
    recommendedScore(a) - recommendedScore(b) ||
    a.gapMinutes - b.gapMinutes ||
    b.minSeats - a.minSeats,
  fewestGaps: (a, b) => a.gapMinutes - b.gapMinutes || a.days - b.days,
  fewestDays: (a, b) => a.days - b.days || a.gapMinutes - b.gapMinutes,
  lateStart: (a, b) => b.earliestStart - a.earliestStart || b.avgStart - a.avgStart,
  earlyEnd: (a, b) => a.latestEnd - b.latestEnd || a.avgEnd - b.avgEnd,
  mostSeats: (a, b) => b.minSeats - a.minSeats || b.totalSeats - a.totalSeats,
};

/** How `mode` orders two options by their stats: negative when `a` goes first. */
export const compareStats = (mode: SortMode) => (a: ScheduleStats, b: ScheduleStats) => {
  if (mode === "default") {
    const full = Number(a.minSeats <= 0) - Number(b.minSeats <= 0);
    if (full) return full;
  }
  if (mode !== "mostSeats" && a.unknownTimes !== b.unknownTimes) return a.unknownTimes - b.unknownTimes;
  return STATS_ORDER[mode](a, b);
};

/** Orders options by the chosen mode. Stable, so ties keep generation order. */
export function sortSchedules<T extends Section>(schedules: T[][], mode: SortMode): T[][] {
  const keyed = schedules.map((schedule, i) => ({ schedule, i, s: scheduleStats(schedule) }));
  const cmp = compareStats(mode);
  keyed.sort((a, b) => cmp(a.s, b.s) || a.i - b.i);
  return keyed.map((k) => k.schedule);
}

/**
 * The first thing `mode` sorts by, as one number where lower goes first. Its
 * ties are broken by the rest of `compareStats`.
 */
export function primaryKey(mode: SortMode, s: ScheduleStats): number {
  // A known schedule could beat this one regardless of its measured hours.
  if (mode !== "mostSeats" && s.unknownTimes) return Infinity;
  switch (mode) {
    case "default":
      return (s.minSeats <= 0 ? FULL_PENALTY : 0) + recommendedScore(s);
    case "fewestGaps":
      return s.gapMinutes;
    case "fewestDays":
      return s.days;
    case "lateStart":
      return -s.earliestStart;
    case "earlyEnd":
      return s.latestEnd;
    case "mostSeats":
      return -s.minSeats;
  }
}

/** Puts every option with a full section after every option without one. */
const FULL_PENALTY = 1e9;

/**
 * What an unfinished option already has for sure: its meetings that are
 * certainly part of the regular week (they run for 4+ weeks or have no
 * dates), split into the 8A week (index 0) and the 8B week (index 1).
 * Adding sections can only grow each of these.
 */
export interface PartialStats {
  /** Per week, per day (0–6): regular meetings that day. */
  dayMeetings: [Int16Array, Int16Array];
  /** Per week, per day: regular meetings that start before 7:00. */
  earlyMeetings: [Int16Array, Int16Array];
  /** Per week, per day: regular meetings that end after 18:20. */
  lateMeetings: [Int16Array, Int16Array];
  earliestStart: number;
  latestEnd: number;
  minSeats: number;
}

/** A section's meetings that count toward `PartialStats`, in minutes. */
export function regularMeetings(section: Section): { day: number; start: number; end: number }[] {
  return section.meetings
    .filter((m) => spanDays(m) >= MIN_WEEKLY_SPAN_DAYS)
    .map((m) => ({ day: DAY_INDEX[m.day], start: toMinutes(m.start), end: toMinutes(m.end) }));
}

/** Whether a meeting of this section counts as early or late in "Recomendado". */
export const isEarly = (start: number) => start < EARLY_BEFORE;
export const isLate = (end: number) => end > LATE_AFTER;

/**
 * A lower bound on `primaryKey` for every option that completes the partial
 * one: no matter which sections come next, the finished option can't sort
 * before it. Gaps and single-class days can shrink as classes are added, so
 * they're left out; days, early and late days never shrink.
 */
export function primaryKeyBound(mode: SortMode, p: PartialStats): number {
  switch (mode) {
    case "default": {
      let hassle = 0;
      for (let w = 0; w < 2; w++) {
        let h = 0;
        for (let d = 0; d < 7; d++) {
          if (p.dayMeetings[w][d] > 0) h += WEIGHTS.day;
          if (p.earlyMeetings[w][d] > 0) h += WEIGHTS.earlyDay;
          if (p.lateMeetings[w][d] > 0) h += WEIGHTS.lateDay;
        }
        hassle = Math.max(hassle, h);
      }
      // A section with 1–3 seats costs extra unless a full one joins, and then the option sorts last anyway.
      if (p.minSeats <= 0) return FULL_PENALTY + hassle;
      return hassle + (p.minSeats <= 3 ? WEIGHTS.lowSeats : 0);
    }
    case "fewestDays": {
      let days = 0;
      for (let w = 0; w < 2; w++) days = Math.max(days, p.dayMeetings[w].reduce((n, c) => n + (c > 0 ? 1 : 0), 0));
      return days;
    }
    case "lateStart":
      return Number.isFinite(p.earliestStart) ? -p.earliestStart : -Infinity;
    case "earlyEnd":
      return Number.isFinite(p.latestEnd) ? p.latestEnd : -Infinity;
    case "mostSeats":
      return Number.isFinite(p.minSeats) ? -p.minSeats : -Infinity;
    case "fewestGaps":
      return -Infinity;
  }
}

const DAY_INDEX: Record<DayOfWeek, number> = {
  MONDAY: 0,
  TUESDAY: 1,
  WEDNESDAY: 2,
  THURSDAY: 3,
  FRIDAY: 4,
  SATURDAY: 5,
  SUNDAY: 6,
};

/** Normalizes stored preferences (older or hand-edited data). */
export function toPreferences(data: unknown): Preferences {
  if (!data || typeof data !== "object") return DEFAULT_PREFERENCES;
  const d = data as Partial<Preferences>;
  const time = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : null);
  return {
    sort: SORT_OPTIONS.some((o) => o.value === d.sort) ? (d.sort as SortMode) : "default",
    earliestStart: time(d.earliestStart),
    latestEnd: time(d.latestEnd),
    freeDays: Array.isArray(d.freeDays) ? d.freeDays.filter((x): x is DayOfWeek => typeof x === "string") : [],
    blocks: Array.isArray(d.blocks)
      ? d.blocks
          .filter(
            (b): b is TimeBlock =>
              !!b && typeof b === "object" && typeof b.day === "string" && !!time(b.start) && !!time(b.end) && b.start < b.end,
          )
          .map((b, i) => ({ ...b, id: typeof b.id === "string" && b.id ? b.id : `block-${i}` }))
      : [],
  };
}

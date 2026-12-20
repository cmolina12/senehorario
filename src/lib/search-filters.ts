// Filters for course search results. They narrow each course's sections; a
// course whose sections are all filtered out is dropped.

import { sectionsMismatch } from "./companions";
import { sectionConflict, type Preferences } from "./preferences";
import type { SelectedMeta } from "./types";
import { deliveryLabel } from "./format";
import { fitsInSchedule } from "./scheduler";
import type { Course, DayOfWeek, ScheduledSection, Section } from "./types";

export type LevelFilter = "" | "PRE" | "POS";
export type DeliveryFilter = "" | "presencial" | "virtual" | "hibrida";
export type CycleFilter = "" | "16" | "8A" | "8B";
export type CreditsFilter = "" | "1" | "2" | "3" | "4";
export type FreeDayFilter = "" | Exclude<DayOfWeek, "SUNDAY">;
export type TimeOfDayFilter = "" | "manana" | "tarde" | "noche";
export type CampusFilter = "" | "bogota" | "caribe" | "medicina" | "externo";

export interface SearchFilters {
  withSeats: boolean;
  fitsSchedule: boolean;
  english: boolean;
  level: LevelFilter;
  delivery: DeliveryFilter;
  cycle: CycleFilter;
  /** "4" means 4 or more. */
  credits: CreditsFilter;
  /** A weekday the section must leave free. */
  freeDay: FreeDayFilter;
  timeOfDay: TimeOfDayFilter;
  campus: CampusFilter;
}

export const NO_FILTERS: SearchFilters = {
  withSeats: false,
  fitsSchedule: false,
  english: false,
  level: "",
  delivery: "",
  cycle: "",
  credits: "",
  freeDay: "",
  timeOfDay: "",
  campus: "",
};

export const hasActiveFilters = (f: SearchFilters) =>
  f.withSeats ||
  f.fitsSchedule ||
  f.english ||
  !!f.level ||
  !!f.delivery ||
  !!f.cycle ||
  !!f.credits ||
  !!f.freeDay ||
  !!f.timeOfDay ||
  !!f.campus;

const DELIVERY: Record<Exclude<DeliveryFilter, "">, ReturnType<typeof deliveryLabel>> = {
  presencial: null,
  virtual: "Virtual",
  hibrida: "Híbrida",
};

// Every meeting has to start in the chosen part of the day.
const TIME_OF_DAY: Record<Exclude<TimeOfDayFilter, "">, (start: string) => boolean> = {
  manana: (start) => start < "12:00",
  tarde: (start) => start >= "12:00" && start < "17:00",
  noche: (start) => start >= "17:00",
};

export function campusGroup(campus: string): Exclude<CampusFilter, ""> {
  if (/caribe/i.test(campus)) return "caribe";
  if (/medicina/i.test(campus)) return "medicina";
  if (/externo/i.test(campus)) return "externo";
  return "bogota";
}

const creditsMatch = (credits: number, f: CreditsFilter) => !f || (f === "4" ? credits >= 4 : credits === Number(f));

function matches(section: Section, f: SearchFilters, others: ScheduledSection[] | null): boolean {
  if (f.withSeats && section.availableSeats <= 0) return false;
  if (f.english && !section.attrs?.includes("INGL")) return false;
  // Plans saved before levels were stored have none; don't hide them.
  if (f.level && section.level && section.level !== f.level) return false;
  if (f.delivery && deliveryLabel(section) !== DELIVERY[f.delivery]) return false;
  if (f.cycle) {
    const half = section.ptrm === "8A" || section.ptrm === "8B";
    if (f.cycle === "16" ? half : section.ptrm !== f.cycle) return false;
  }
  const times = section.sessions?.length ? [...section.meetings, ...section.sessions] : section.meetings;
  if (f.freeDay && times.some((m) => m.day === f.freeDay)) return false;
  const matchesTime = f.timeOfDay && TIME_OF_DAY[f.timeOfDay];
  if (matchesTime && (!times.length || !times.every((m) => matchesTime(m.start)))) return false;
  if (f.campus && campusGroup(section.campus) !== f.campus) return false;
  if (others && !fitsInSchedule(section, others)) return false;
  return true;
}

export interface FitContext {
  preferences: Preferences;
  meta: SelectedMeta;
  groups: string[][];
  pins: Record<string, string>;
}

export interface FilteredCourse extends Course {
  /** Sections before filtering. */
  totalSections: number;
}

/**
 * Applies the filters to search results. `schedule` is the option on screen,
 * used by "fits my schedule"; a course already in it is checked against the
 * rest of the option, so its other sections still show up as swaps.
 */
export function filterCourses(
  courses: Course[],
  filters: SearchFilters,
  schedule: ScheduledSection[] | null,
  context?: FitContext,
): FilteredCourse[] {
  return courses
    .filter((course) => creditsMatch(course.credits, filters.credits))
    .map((course) => {
      const slot = context?.groups.find((g) => g.includes(course.code)) ?? [course.code];
      const others = filters.fitsSchedule && schedule ? schedule.filter((s) => !slot.includes(s.courseCode)) : null;
      const pinned = slot.find((code) => context?.pins[code]);
      const meta = { ...context?.meta };
      if (course.sectionIds !== null) {
        meta[course.code] = {
          title: course.title, credits: course.credits,
          sectionIds: course.sectionIds ?? course.sections.map((s) => s.sectionId),
        };
      }
      return {
        ...course,
        sectionIds: course.sectionIds === undefined ? course.sections.map((s) => s.sectionId) : course.sectionIds,
        sections: course.sections.filter((s) => {
          if (!matches(s, filters, others)) return false;
          if (!others) return true;
          if (pinned && (pinned !== course.code || context?.pins[pinned] !== s.nrc)) return false;
          if (context && sectionConflict(s, context.preferences)) return false;
          const candidate = { courseCode: course.code, sectionId: s.sectionId };
          return !others.some((other) => sectionsMismatch(candidate, other, meta));
        }),
        totalSections: course.sections.length,
      };
    })
    .filter((course) => course.sections.length > 0);
}

/** Restores saved filters, ignoring anything that doesn't fit the current shape. */
export function toSearchFilters(data: unknown): SearchFilters {
  if (!data || typeof data !== "object") return NO_FILTERS;
  const d = data as Partial<Record<keyof SearchFilters, unknown>>;
  const oneOf = <T extends string>(v: unknown, options: readonly T[]): T =>
    options.includes(v as T) ? (v as T) : options[0];
  return {
    withSeats: d.withSeats === true,
    fitsSchedule: d.fitsSchedule === true,
    english: d.english === true,
    level: oneOf(d.level, ["", "PRE", "POS"] as const),
    delivery: oneOf(d.delivery, ["", "presencial", "virtual", "hibrida"] as const),
    cycle: oneOf(d.cycle, ["", "16", "8A", "8B"] as const),
    credits: oneOf(d.credits, ["", "1", "2", "3", "4"] as const),
    freeDay: oneOf(d.freeDay, ["", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const),
    timeOfDay: oneOf(d.timeOfDay, ["", "manana", "tarde", "noche"] as const),
    campus: oneOf(d.campus, ["", "bogota", "caribe", "medicina", "externo"] as const),
  };
}

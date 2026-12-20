// localStorage persistence for the planner. Keys and JSON shape match the
// Angular app so existing saved state, saved plans and exported plan files
// keep working. (Old snapshots also carry `scheduleOptions`; it is ignored
// because schedules are regenerated from the selected sections.)

import { validDate, validTime } from "./date-time";
import { WEEK_DAYS } from "./format";
import { toGroups } from "./groups";
import { toPins, type Pins } from "./pins";
import { toPreferences, type Preferences } from "./preferences";
import { toProfile, type Profile } from "./reservations";
import { toSearchFilters, type SearchFilters } from "./search-filters";
import { sectionKey, type SelectedMeta, type SelectedSections } from "./types";

const STATE_KEY = "planningState";
const PLANS_KEY = "savedPlans";
const PREFERENCES_KEY = "schedulePreferences";
const SEARCH_FILTERS_KEY = "searchFilters";
const ACTIVE_PLAN_KEY = "activePlan";
const PROFILE_KEY = "myProfile";

export interface PlanSnapshot {
  selectedSectionsByCourse: SelectedSections;
  selectedCoursesMeta: SelectedMeta;
  selectedScheduleIndex: number;
  /**
   * Section keys (term-NRC) of the option on screen, to find it again when
   * the options come out in another order (newer plans only).
   */
  selectedOption?: string[];
  /** "Elige uno" groups of course codes (newer plans only). */
  courseGroups?: string[][];
  /** Pinned section per course: course code -> NRC (newer plans only). */
  pinnedSections?: Pins;
  savedAt?: string;
}

export type SavedPlans = Record<string, PlanSnapshot>;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not save ${key} to localStorage.`, error);
    return false;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

const strings = (v: unknown) => Array.isArray(v) && v.every((item) => typeof item === "string");
const optionalText = (v: unknown) => v === undefined || typeof v === "string";

function isMeetingList(value: unknown, dated = false): boolean {
  return Array.isArray(value) && value.every((m) => {
    if (!isObject(m) || !WEEK_DAYS.some((day) => m.day === day) || typeof m.location !== "string") return false;
    if (!validTime(m.start) || !validTime(m.end) || m.start.slice(0, 5) >= m.end.slice(0, 5)) return false;
    if (!dated && m.startDate === undefined && m.endDate === undefined) return m.excludedDates === undefined;
    if (!validDate(m.startDate) || !validDate(m.endDate) || m.startDate > m.endDate) return false;
    if (dated && m.startDate !== m.endDate) return false;
    return m.excludedDates === undefined || (Array.isArray(m.excludedDates) && m.excludedDates.every(validDate));
  });
}

function isSectionLike(v: unknown): boolean {
  return (
    isObject(v) &&
    typeof v.nrc === "string" && !!v.nrc &&
    typeof v.term === "string" && /^\d{6}$/.test(v.term) &&
    typeof v.sectionId === "string" && typeof v.ptrm === "string" &&
    optionalText(v.campus) && optionalText(v.notes) && optionalText(v.title) && optionalText(v.level) &&
    Number.isFinite(v.availableSeats) && Number.isFinite(v.totalSeats) &&
    (v.professors === undefined || strings(v.professors)) &&
    (v.attrs === undefined || strings(v.attrs)) &&
    isMeetingList(v.meetings) &&
    (v.sessions === undefined || isMeetingList(v.sessions, true))
  );
}

/** Normalizes anything that looks like a plan snapshot; null if it isn't one. */
export function toSnapshot(data: unknown): PlanSnapshot | null {
  if (!isObject(data)) return null;
  const d = data as Partial<PlanSnapshot>;
  if (!isObject(d.selectedSectionsByCourse) || !isObject(d.selectedCoursesMeta)) return null;
  const sectionsValid = Object.values(d.selectedSectionsByCourse).every(
    (list) => Array.isArray(list) && list.every(isSectionLike),
  );
  if (!sectionsValid || !Object.values(d.selectedCoursesMeta).every((m) =>
    isObject(m) && typeof m.title === "string" && Number.isFinite(m.credits) &&
    (m.sectionIds === undefined || strings(m.sectionIds))
  )) return null;
  return {
    selectedSectionsByCourse: d.selectedSectionsByCourse,
    selectedCoursesMeta: d.selectedCoursesMeta,
    selectedScheduleIndex: typeof d.selectedScheduleIndex === "number" && Number.isInteger(d.selectedScheduleIndex) ? d.selectedScheduleIndex : 0,
    selectedOption:
      Array.isArray(d.selectedOption) && d.selectedOption.every((k) => typeof k === "string") ? d.selectedOption : undefined,
    courseGroups: toGroups(d.courseGroups),
    pinnedSections: toPins(d.pinnedSections),
    savedAt: typeof d.savedAt === "string" ? d.savedAt : undefined,
  };
}

export const loadPlanningState = () => toSnapshot(read(STATE_KEY));
export const savePlanningState = (state: PlanSnapshot) => write(STATE_KEY, state);

/** Saved plans, skipping any entry that isn't a valid snapshot. */
export function loadSavedPlans(): SavedPlans {
  const raw = read<unknown>(PLANS_KEY);
  if (!isObject(raw)) return {};
  const plans: SavedPlans = {};
  for (const [name, value] of Object.entries(raw)) {
    const snapshot = toSnapshot(value);
    if (snapshot) plans[name] = snapshot;
  }
  return plans;
}
export const persistSavedPlans = (plans: SavedPlans) => write(PLANS_KEY, plans);

/** Name of the saved plan being edited, if the selection came from (or was saved as) one. */
export function loadActivePlan(): string | null {
  const name = read<unknown>(ACTIVE_PLAN_KEY);
  return typeof name === "string" && name ? name : null;
}
export const saveActivePlan = (name: string | null) => write(ACTIVE_PLAN_KEY, name);

/**
 * What makes two snapshots the same plan: courses, sections, groups and pins.
 * The option being viewed is left out, so browsing options isn't a change.
 */
export function planSignature(snapshot: PlanSnapshot): string {
  const sections = Object.entries(snapshot.selectedSectionsByCourse)
    .map(([code, list]) => `${code}:${list.map(sectionKey).sort().join(",")}`)
    .sort();
  const groups = (snapshot.courseGroups ?? []).map((g) => [...g].sort().join("~")).sort();
  const pins = Object.entries(snapshot.pinnedSections ?? {})
    .map(([code, nrc]) => `${code}=${nrc}`)
    .sort();
  return JSON.stringify([sections, groups, pins]);
}

export const loadPreferences = (): Preferences => toPreferences(read(PREFERENCES_KEY));
export const savePreferences = (prefs: Preferences) => write(PREFERENCES_KEY, prefs);

export const loadProfile = (): Profile => toProfile(read(PROFILE_KEY));
export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

export const loadSearchFilters = (): SearchFilters => toSearchFilters(read(SEARCH_FILTERS_KEY));
export const saveSearchFilters = (filters: SearchFilters) => write(SEARCH_FILTERS_KEY, filters);

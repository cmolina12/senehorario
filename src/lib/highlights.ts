// The summary of the option on screen: what its week is like and what it
// wins among all the options (fewest days, fewest gaps…), written from the
// same numbers the sort orders use.

import { dayName, plural, WEEK_DAYS } from "./format";
import { compareStats, type ScheduleStats, type SortMode } from "./preferences";
import { isProfileEmpty, quotaUncertain, quotaForMe, type Profile, type ProgramQuota } from "./reservations";
import { sectionKey, type DayOfWeek, type ScheduledSection } from "./types";

const CRITERIA: { label: string; mode: SortMode }[] = [
  { label: "Recomendada", mode: "default" },
  { label: "Menos días", mode: "fewestDays" },
  { label: "Menos huecos", mode: "fewestGaps" },
  { label: "Sales más temprano", mode: "earlyEnd" },
  { label: "Empiezas más tarde", mode: "lateStart" },
  { label: "Cupos más holgados", mode: "mostSeats" },
];

export interface Highlight {
  index: number;
  labels: string[];
}

/**
 * The option that wins each criterion (the first one on ties, so the current
 * order breaks them), grouped by option. Criteria where every option is the
 * same are left out, and there's nothing to compare with fewer than two.
 */
export function optionHighlights(stats: ScheduleStats[]): Highlight[] {
  if (stats.length < 2) return [];
  const byIndex = new Map<number, string[]>();
  for (const { label, mode } of CRITERIA) {
    const compare = compareStats(mode);
    const index = stats.reduce((best, s, i) => compare(s, stats[best]) < 0 ? i : best, 0);
    if (mode !== "mostSeats" && stats[index].unknownTimes) continue;
    if (stats.every((s) => compare(s, stats[index]) === 0)) continue;
    byIndex.set(index, [...(byIndex.get(index) ?? []), label]);
  }
  return [...byIndex].map(([index, labels]) => ({ index, labels }));
}

const clock = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2, "0")}`;

function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const listJoin = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");

export interface SummaryStat {
  value: string;
  label: string;
}

export interface SummaryNote {
  text: string;
  /** Bootstrap icon class. */
  icon: string;
  /** Something to watch out for (6:30 classes, no lunch, few seats). */
  warn?: boolean;
}

export interface OptionSummary {
  /** Days, gaps and hours, the numbers that define the week. */
  stats: SummaryStat[];
  /** Notes worth a glance, warnings first. */
  notes: SummaryNote[];
}

const shortDay = (d: DayOfWeek) => dayName(d).slice(0, 3).toLowerCase();

/** What an option's week is like: three key numbers and a few notes. */
export function optionSummary(schedule: ScheduledSection[], s: ScheduleStats, programNote?: ProgramNote | null): OptionSummary {
  const stats: SummaryStat[] = [];
  const notes: SummaryNote[] = [];
  if (s.unknownTimes) {
    notes.push({ icon: "bi-clock-history", warn: true, text: "Hay secciones sin horario. No se pueden descartar todos los choques." });
  }
  for (const code of combinedCourses(schedule)) {
    notes.push({ icon: "bi-exclamation-triangle", warn: true, text: cycleWarning(code) });
  }
  if (programNote) notes.push(programNote);
  const days = (n: number) => `${n} ${plural(n, "día", "días")}`;
  if (s.days > 0) {
    const free = WEEK_DAYS.slice(0, 5).filter((d) => !s.weekDays.includes(d));
    stats.push({
      value: days(s.days),
      label:
        free.length > 0 && free.length <= 2
          ? `${listJoin(free.map(shortDay))} ${plural(free.length, "libre", "libres")}`
          : "a la semana",
    });
    stats.push(
      s.gapMinutes > 0
        ? { value: duration(s.gapMinutes), label: "de huecos" }
        : { value: "Sin huecos", label: "entre clases" },
    );
    stats.push({ value: `${clock(s.earliestStart)}–${clock(s.latestEnd)}`, label: "de clase" });
    if (s.earlyDays > 0) notes.push({ icon: "bi-alarm", text: `${s.earlyDays === 1 ? "Un día" : `${s.earlyDays} días`} con clase a las 6:30`, warn: true });
    if (s.lunchlessDays > 0) {
      notes.push({
        icon: "bi-cup-hot",
        text: `${s.lunchlessDays === 1 ? "Un día" : `${s.lunchlessDays} días`} sin tiempo para almorzar`,
        warn: true,
      });
    }
  }
  // Seats only come up when one is about to run out.
  const tightest = schedule.reduce<ScheduledSection | null>(
    (min, sec) => (!min || sec.availableSeats < min.availableSeats ? sec : min),
    null,
  );
  if (tightest && tightest.availableSeats <= 3 && (tightest.availableSeats <= 0 || programNote?.key !== sectionKey(tightest))) {
    const n = tightest.availableSeats;
    const name = `${tightest.courseCode} sección ${tightest.sectionId}`;
    notes.push({
      icon: "bi-people",
      text: n <= 0 ? `${name} no tiene cupos` : `${name} solo tiene ${n} ${plural(n, "cupo", "cupos")}`,
      warn: true,
    });
  }
  if (s.singleClassDays > 0) notes.push({ icon: "bi-1-circle", text: `${days(s.singleClassDays)} con una sola clase` });
  return { stats, notes };
}

type ProgramNote = SummaryNote & { key: string };

/**
 * For a student who filled in their profile: the tightest section counting only
 * the seats they can actually use (their group, or "otros programas"). Null
 * when nothing is tight or nothing has loaded yet.
 */
export function programSeatNote(
  schedule: ScheduledSection[],
  quotas: Record<string, ProgramQuota[] | "error">,
  profile: Profile,
): ProgramNote | null {
  if (isProfileEmpty(profile)) return null;
  let tightest: { section: ScheduledSection; quota: ProgramQuota | null } | null = null;
  for (const section of schedule) {
    const q = quotas[sectionKey(section)];
    if (!Array.isArray(q) || q.length === 0) continue;
    if (quotaUncertain(q, profile) || section.availableSeats <= 0) continue;
    const quota = quotaForMe(q, profile);
    const seats = quota?.available ?? -1;
    if (!tightest || seats < (tightest.quota?.available ?? -1)) tightest = { section, quota };
  }
  if (!tightest) return null;
  const name = `${tightest.section.courseCode} sección ${tightest.section.sectionId}`;
  const { quota } = tightest;
  const key = sectionKey(tightest.section);
  if (!quota) return { key, icon: "bi-person-x", text: `${name} no recibe a tu programa`, warn: true };
  if (quota.available > 3) return null;
  // From "otros programas" or their own group, these are the seats they can use.
  const n = quota.available;
  return {
    key,
    icon: "bi-people",
    text: n <= 0 ? `${name} no tiene cupos para tu programa` : `${name} solo tiene ${n} ${plural(n, "cupo", "cupos")} para tu programa`,
    warn: true,
  };
}

export function combinedCourses(schedule: ScheduledSection[]): string[] {
  const first = new Set(schedule.filter((s) => s.ptrm === "8A").map((s) => s.courseCode));
  return schedule.filter((s) => s.ptrm === "8B" && first.has(s.courseCode)).map((s) => s.courseCode);
}

export const cycleWarning = (code: string) =>
  `${code} incluye dos secciones (8A y 8B). Verifica en Banner si puedes inscribir ambas.`;

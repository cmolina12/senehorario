// The summary of the option on screen: what its week is like and what it
// wins among all the options (fewest days, fewest gaps…), written from the
// same numbers the sort orders use.

import { dayName, plural, WEEK_DAYS } from "./format";
import { recommendedScore, type ScheduleStats } from "./preferences";
import type { ScheduledSection } from "./types";

interface Criterion {
  label: string;
  /** Lower is better. */
  key: (s: ScheduleStats) => number;
}

const CRITERIA: Criterion[] = [
  {
    label: "Recomendada",
    // Same order as the "Recomendado" sort, tie-breaks included.
    key: (s) => (s.minSeats <= 0 ? 1e13 : 0) + recommendedScore(s) * 1e7 + s.gapMinutes * 1e3 - Math.min(s.minSeats, 999),
  },
  { label: "Menos días", key: (s) => s.days * 10_000 + s.gapMinutes },
  { label: "Menos huecos", key: (s) => s.gapMinutes * 100 + s.days },
  { label: "Sales más temprano", key: (s) => s.latestEnd * 10_000 + s.avgEnd },
  { label: "Empiezas más tarde", key: (s) => -(s.earliestStart * 10_000 + s.avgStart) },
  { label: "Cupos más holgados", key: (s) => -(s.minSeats * 100_000 + s.totalSeats) },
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
  for (const { label, key } of CRITERIA) {
    const values = stats.map(key);
    const best = Math.min(...values);
    if (values.every((v) => v === best)) continue;
    const index = values.indexOf(best);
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

/** A few plain sentences about an option's week. */
export function optionSummary(schedule: ScheduledSection[], s: ScheduleStats): string[] {
  const lines: string[] = [];
  if (s.days > 0) {
    const free = WEEK_DAYS.slice(0, 5).filter((d) => !s.weekDays.includes(d));
    const freeText =
      free.length > 0 && free.length <= 2
        ? `, con ${listJoin(free.map((d) => dayName(d).toLowerCase()))} ${plural(free.length, "libre", "libres")}`
        : "";
    lines.push(`Vas ${s.days} ${plural(s.days, "día", "días")} a la universidad${freeText}.`);
    lines.push(s.gapMinutes > 0 ? `${duration(s.gapMinutes)} de huecos entre clases en la semana.` : "Sin huecos entre clases.");
    lines.push(`Empiezas desde las ${clock(s.earliestStart)} y terminas a más tardar a las ${clock(s.latestEnd)}.`);
    const days = (n: number) => `${n} ${plural(n, "día", "días")}`;
    if (s.earlyDays > 0) lines.push(`${days(s.earlyDays)} con clase a las 6:30.`);
    if (s.singleClassDays > 0) lines.push(`${days(s.singleClassDays)} con una sola clase.`);
    if (s.lunchlessDays > 0) lines.push(`${days(s.lunchlessDays)} sin espacio para almorzar entre 12:00 y 14:00.`);
  }
  const tightest = schedule.reduce<ScheduledSection | null>(
    (min, sec) => (!min || sec.availableSeats < min.availableSeats ? sec : min),
    null,
  );
  if (tightest) {
    const name = `${tightest.courseCode} sección ${tightest.sectionId}`;
    const n = tightest.availableSeats;
    lines.push(
      n <= 0
        ? `${name} no tiene cupos libres.`
        : n <= 3
          ? `Ojo: ${name} solo tiene ${n} ${plural(n, "cupo", "cupos")}.`
          : `Todas tus secciones tienen al menos ${n} cupos libres.`,
    );
  }
  return lines;
}

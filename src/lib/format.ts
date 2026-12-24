// Display helpers used across the planner UI.

import { PROFESSORS_BASE, professorSlug } from "./professors";
import type { DayOfWeek, Meeting, Section } from "./types";

const DAY_LABELS: Record<string, string> = {
  mon: "Lun",
  tue: "Mar",
  wed: "Mié",
  thu: "Jue",
  fri: "Vie",
  sat: "Sáb",
  sun: "Dom",
};

export function dayLabel(day: string): string {
  const key = (day || "").toLowerCase().slice(0, 3);
  return DAY_LABELS[key] ?? day?.slice(0, 3) ?? "";
}

export const WEEK_DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

const DAY_NAMES: Record<DayOfWeek, string> = {
  MONDAY: "Lunes",
  TUESDAY: "Martes",
  WEDNESDAY: "Miércoles",
  THURSDAY: "Jueves",
  FRIDAY: "Viernes",
  SATURDAY: "Sábado",
  SUNDAY: "Domingo",
};

export const dayName = (day: DayOfWeek) => DAY_NAMES[day] ?? day;

/** Online classes come as ".VIRTUAL .VIRT" instead of a building and room. */
const isVirtualPart = (location: string) => /(^|[\s.])VIRT/i.test(location);

// Overlapping meetings merged into one block keep each location, " / "-separated.
const locationParts = (location: string) => location.split(" / ");

export type Delivery = "Virtual" | "Híbrida";

/** Whether a meeting is online, partly online (merged blocks) or in person (null). */
export function meetingDelivery(location: string): Delivery | null {
  const parts = locationParts(location);
  const online = parts.filter(isVirtualPart).length;
  if (online === 0) return null;
  return online === parts.length ? "Virtual" : "Híbrida";
}

/** "Virtual" when every meeting is online, "Híbrida" when only some are. */
export function deliveryLabel(section: Pick<Section, "attrs" | "campus" | "meetings">): Delivery | null {
  const kinds = section.meetings.map((m) => meetingDelivery(m.location));
  if (kinds.length > 0 && kinds.every((k) => k === "Virtual")) return "Virtual";
  if (kinds.some((k) => k !== null)) return "Híbrida";
  if (campusOnlyHybrid(section)) return "Híbrida";
  if (section.campus?.toUpperCase() === "VIRTUAL" || section.attrs?.includes("VIRT")) return "Virtual";
  return null;
}

/**
 * The catalog labels the campus "…PRESENCIAL/VIRTUAL" but no room is online,
 * so we can't tell which sessions are virtual.
 */
function campusOnlyHybrid(section: Pick<Section, "campus" | "meetings">): boolean {
  if (!section.campus?.toUpperCase().endsWith("/VIRTUAL")) return false;
  return section.meetings.every((m) => meetingDelivery(m.location) === null);
}

/** Caveat to show next to a delivery label that only comes from the campus field. */
export function deliveryNote(section: Pick<Section, "campus" | "meetings">): string | null {
  return campusOnlyHybrid(section)
    ? "La oferta la marca como presencial/virtual, pero no dice qué sesiones son virtuales. Confírmalo con el profesor."
    : null;
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2026-08-22" -> "22 ago" */
export function shortDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1] ?? ""}`.trim();
}

/** "Sáb 22 ago · 7:00–9:50 a. m." for a one-off dated session. */
export const sessionLabel = (m: Meeting) =>
  `${dayLabel(m.day)} ${shortDate(m.startDate!)} · ${shortRange(m.start, m.end)}`;

/** "10 sesiones · 6 ago – 26 nov" for sections with many dated sessions. */
export const sessionsSummary = (sessions: Meeting[]) =>
  `${sessions.length} sesiones · ${shortDate(sessions[0].startDate!)} – ${shortDate(sessions.at(-1)!.startDate!)}`;

/** The catalog fills unassigned rooms with dashes. */
export function formatLocation(location: string): string {
  const parts = locationParts(location).map((part) => {
    if (isVirtualPart(part)) return "Virtual";
    return /[\p{L}\p{N}]/u.test(part) ? part.trim() : "Salón por asignar";
  });
  return [...new Set(parts)].join(" / ");
}

/** "10:42 a. m." in Bogotá time, for "checked at" notes. */
/** Non-breaking spaces keep "a. m." from splitting across lines. */
export const clockTime = (date: Date) =>
  date
    .toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" })
    .replace(/\s/g, "\u00a0");

/** Joins class names, skipping falsy values. */
export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Non-breaking, like clockTime. */
const meridiem = (minutes: number) => (minutes % 1440 < 720 ? "a.\u00a0m." : "p.\u00a0m.");
const hour12 = (minutes: number) => Math.floor(minutes / 60) % 12 || 12;

/** Minutes since midnight as "6:30", without a. m./p. m. */
export const bareClock = (minutes: number) => `${hour12(minutes)}:${String(Math.round(minutes % 60)).padStart(2, "0")}`;

/** Minutes since midnight as "6:30 a. m." */
export const minutesLabel = (minutes: number) => `${bareClock(minutes)}\u00a0${meridiem(minutes)}`;

/** A whole hour for a compact axis: 17 -> "5 p. m." */
export const hourLabel = (hour: number) => `${hour12(hour * 60)}\u00a0${meridiem(hour * 60)}`;

/** "18:30:00" -> "6:30 p. m." */
export const timeLabel = (time: string) => minutesLabel(minutesOf(time));

/** "6:30–7:50 a. m.", or "11:00 a. m.–6:20 p. m." when it crosses noon. */
export function minutesRange(start: number, end: number): string {
  const from = meridiem(start) === meridiem(end) ? bareClock(start) : minutesLabel(start);
  return `${from}–${minutesLabel(end)}`;
}

/**
 * A class's hours in pieces, since very narrow blocks drop the closing
 * a. m./p. m. and then the end. Only the end is marked ("11:00–12:20 p. m."): under
 * twelve hours, that leaves a single reading.
 */
export function shortRangeParts(start: string, end: string): { from: string; to: string; meridiem: string } {
  const [from, to] = [minutesOf(start), minutesOf(end)];
  const first = to - from < 720 ? bareClock(from) : minutesLabel(from);
  return { from: first, to: bareClock(to), meridiem: meridiem(to) };
}

/** "11:00:00", "12:20:00" -> "11:00–12:20 p. m." */
export function shortRange(start: string, end: string): string {
  const parts = shortRangeParts(start, end);
  return `${parts.from}–${parts.to}\u00a0${parts.meridiem}`;
}

/** Whether a section runs for only half the semester. */
export const isHalfTerm = (section: Pick<Section, "ptrm">) => section.ptrm === "8A" || section.ptrm === "8B";

export function cicloLabel(section: Pick<Section, "ptrm">): string {
  if (section.ptrm === "8A") return "Primer ciclo (8A)";
  if (section.ptrm === "8B") return "Segundo ciclo (8B)";
  if (section.ptrm === "1") return "16 semanas";
  return section.ptrm;
}

export function termLabel(section: Pick<Section, "term">): string {
  if (section.term === "202519" || section.term === "202619") return "Intersemestral";
  return section.term;
}

/** Best-guess link to a professor's Los Estudiantes profile. */
export function professorUrl(name: string): string {
  return PROFESSORS_BASE + professorSlug(name);
}

// Spanish connectors stay lowercase unless they start the text.
const MINOR_WORDS = new Set(["a", "al", "con", "de", "del", "el", "en", "la", "las", "lo", "los", "para", "por", "un", "una", "y"]);

/** "MODELOS DE CONTROL" -> "Modelos de Control"; Roman numerals stay upper-case. */
export function titleCase(text: string): string {
  let first = true;
  return text.replace(/[\p{L}\p{N}]+/gu, (w) => {
    const lower = w.toLowerCase();
    const isFirst = first;
    first = false;
    if (/^[ivx]+$/.test(lower) && lower.length <= 4 && !isFirst) return w.toUpperCase();
    if (!isFirst && MINOR_WORDS.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}

/**
 * A section's title for places that already show its cycle. The catalog adds
 * "(CICLO 1 DE 8 SEMANAS)" to half-semester courses; it repeats the 8A/8B badge
 * and is wrong for courses offered in both cycles, since they share one title.
 */
export function sectionTitle(section: Pick<Section, "ptrm"> & { courseTitle?: string }): string {
  const title = section.courseTitle ?? "";
  if (!isHalfTerm(section)) return titleCase(title);
  return titleCase(
    title
      .replace(/\s*-?\s*CICLO\s+\d\s+(DE|-)\s+8\s+SEM[A-Z]*\.?/i, "")
      .replace(/\s*\(\s*\)/, "")
      .trim(),
  );
}

export const ATTR_LABELS = [
  { code: "ECUR", label: "Tipo E" },
  { code: "EPSI", label: "Epsilon" },
  { code: "INGL", label: "Inglés" },
  { code: "VIRT", label: "Virtual" },
  { code: "SEMP", label: "Semi-presencial" },
];

export const CBU_AREA_FILTERS = [
  { value: "H", label: "Culturas y Humanidades" },
  { value: "T", label: "Ciencia y Tecnología" },
];

export function attrLabel(attr: string): string {
  return ATTR_LABELS.find((f) => f.code === attr)?.label ?? attr;
}

export type SeatLevel = "available" | "low" | "full";

/** Sections the catalog marks as closed: they're registered through sisinfo, not Banner. */
export const isClosedSection = (section: Pick<Section, "notes">) => /\bsecci[oó]n cerrada\b/i.test(section.notes ?? "");

/** "full" only when no seats are left; any free seat at or under half is "low". */
export function seatLevel(section: Pick<Section, "availableSeats" | "totalSeats">): SeatLevel {
  if (section.availableSeats <= 0 || section.totalSeats <= 0) return "full";
  return section.availableSeats / section.totalSeats > 0.5 ? "available" : "low";
}

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

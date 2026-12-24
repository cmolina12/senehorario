// Converts generated schedules into FullCalendar events, including the special
// rendering for half-semester (8A/8B) sections. Event markup is styled by the
// .ev* rules in globals.css.

import type { EventInput } from "@fullcalendar/core";
import { isHalfTerm, meetingDelivery, sectionTitle, shortRangeParts, type Delivery } from "./format";
import { toMinutes } from "./scheduler";
import { sectionKey, type DayOfWeek, type Meeting, type ScheduledSection, type Section } from "./types";

// Color palette for courses (matches the university's official platform)
export const COURSE_COLORS = [
  "#67A6D4",
  "#A05DD4",
  "#E1A557",
  "#C78A6B",
  "#E1628B",
  "#9595FF",
  "#81BA6C",
  "#62E1C9",
];

/** Color for a course, by its position among the selected courses. */
export function courseColor(codes: string[], code: string): string {
  const idx = Math.max(0, codes.indexOf(code));
  return COURSE_COLORS[idx % COURSE_COLORS.length];
}

// Fixed week the calendar displays (Monday 2025-07-28).
export const CALENDAR_BASE_DATE = "2025-07-28";

const DAY_OFFSET: Record<DayOfWeek, number> = {
  MONDAY: 0,
  TUESDAY: 1,
  WEDNESDAY: 2,
  THURSDAY: 3,
  FRIDAY: 4,
  SATURDAY: 5,
  SUNDAY: 6,
};

export interface EventProps {
  section: ScheduledSection;
  courseCode: string;
  courseTitle?: string;
  courseCredits?: number;
  color: string;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Local (timezone-less) ISO datetime for a meeting time in the display week. */
function toDateTime(day: DayOfWeek, time: string): string {
  const d = new Date(`${CALENDAR_BASE_DATE}T00:00:00`);
  d.setDate(d.getDate() + DAY_OFFSET[day]);
  const [h, m] = time.split(":");
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `${date}T${h.padStart(2, "0")}:${(m ?? "00").padStart(2, "0")}:00`;
}

/**
 * How much text a class has room for, from its length. Under an hour the code
 * and time share a line; from 100 and 120 minutes the title can wrap to two
 * and three lines (see .ev-short and .ev-title in globals.css).
 */
function sizeClass(minutes: number): string | null {
  if (minutes < 60) return "ev-short";
  if (minutes >= 120) return "ev-title-3";
  if (minutes >= 100) return "ev-title-2";
  return null;
}

function makeEvent(
  section: ScheduledSection,
  meeting: Meeting,
  color: string,
  html: string,
  classNames: string[],
): EventInput {
  const extendedProps: EventProps = {
    section,
    courseCode: section.courseCode,
    courseTitle: section.courseTitle,
    courseCredits: section.courseCredits,
    color,
  };
  const size = sizeClass(toMinutes(meeting.end) - toMinutes(meeting.start));
  return {
    title: html,
    start: toDateTime(meeting.day, meeting.start),
    end: toDateTime(meeting.day, meeting.end),
    classNames: size ? [...classNames, size] : classNames,
    extendedProps,
  };
}

// The label collapses to just the icon in narrow blocks (see .ev-virtual-text),
// so the title and aria-label keep it readable.
const deliveryTag = (delivery: Delivery | null) =>
  delivery
    ? `<span class="ev-virtual" title="${delivery}" aria-label="${delivery}"><i class="bi bi-camera-video" aria-hidden="true"></i><span class="ev-virtual-text" aria-hidden="true">${delivery}</span></span>`
    : "";

// The hidden separator keeps "MMBA4401 · 2 8A" from reading as section "28A"
// for screen readers and copied text.
const badge = (ptrm: string) => `<span class="sr-only"> · ciclo </span><span class="ev-badge">${escapeHtml(ptrm)}</span>`;

// The tightest side-by-side halves break the code after its letters ("MISW" / "4201").
const courseHtml = (sec: ScheduledSection) => {
  const code = escapeHtml(sec.courseCode);
  return isHalfTerm(sec) ? code.replace(/^([A-Z]+)(?=\d)/, "$1<wbr>") : code;
};

function eventHtml(heading: string, sec: ScheduledSection, meeting: Meeting): string {
  const { from, to, meridiem } = shortRangeParts(meeting.start, meeting.end);
  return (
    `<div class="ev">` +
    `<div class="ev-code">${heading}</div>` +
    `<div class="ev-title">${escapeHtml(sectionTitle(sec))}</div>` +
    `<div class="ev-time">${from}<span class="ev-until">–${to}</span><span class="ev-meridiem">&nbsp;${meridiem}</span>${deliveryTag(meetingDelivery(meeting.location))}</div>` +
    `</div>`
  );
}

const PIN_ICON = `<i class="bi bi-pin-angle-fill ev-pin" aria-label="Fijada"></i>`;

/**
 * `courseOrder` decides colors (defaults to the order courses appear in the
 * schedule); sections whose key is in `pinned` get a pin next to their code.
 */
export function scheduleToEvents(
  schedule: ScheduledSection[],
  courseOrder?: string[],
  pinned: ReadonlySet<string> = new Set(),
): EventInput[] {
  const heading = (sec: ScheduledSection, extra = "") =>
    `<span class="ev-course">${courseHtml(sec)}</span>` +
    `<span class="ev-meta"><span class="ev-section">&nbsp;· ${escapeHtml(sec.sectionId)}</span>` +
    `${extra}${pinned.has(sectionKey(sec)) ? PIN_ICON : ""}</span>`;
  const order = courseOrder ?? [...new Set(schedule.map((s) => s.courseCode))];
  const colorFor = (code: string) => courseColor(order, code);

  // FullCalendar lays simultaneous halves side by side, with independent
  // start/end times and a keyboard target for each section.
  return schedule.flatMap((sec) => {
    const isHalf = isHalfTerm(sec);
    const cls = isHalf ? ["ev-half", `ptrm-${sec.ptrm.toLowerCase()}`] : [];
    const label = heading(sec, isHalf ? badge(sec.ptrm) : "");
    return sec.meetings.map((m) => makeEvent(sec, m, colorFor(sec.courseCode), eventHtml(label, sec, m), cls));
  });
}

export interface VisibleRange {
  slotMinTime: string; // "07:00:00"
  slotMaxTime: string;
  hiddenDays: number[]; // FullCalendar day numbers (0 = Sunday)
}

const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 18;

/**
 * Hours and days the calendar should show for a set of candidate sections:
 * fitted to their meetings (so switching options doesn't make the grid jump),
 * never narrower than 7:00–18:00, and Saturday only when something meets then.
 */
export function visibleRange(sections: Section[], extra: Meeting[] = []): VisibleRange {
  const meetings = [...sections.flatMap((s) => s.meetings), ...extra];
  let start = DEFAULT_START_HOUR;
  let end = DEFAULT_END_HOUR;
  for (const m of meetings) {
    start = Math.min(start, Math.floor(toMinutes(m.start) / 60));
    end = Math.max(end, Math.ceil(toMinutes(m.end) / 60));
  }
  const hh = (h: number) => `${String(Math.max(0, Math.min(24, h))).padStart(2, "0")}:00:00`;
  // Weekends only when something meets then (Sunday: medicine rotations).
  const hiddenDays = [0, 6].filter((n) => !meetings.some((m) => m.day === (n === 0 ? "SUNDAY" : "SATURDAY")));
  return {
    slotMinTime: hh(start),
    slotMaxTime: hh(end),
    hiddenDays,
  };
}

/** Blocked time drawn as striped background areas (not clickable). */
export function blockEvents(blocks: { id: string; day: DayOfWeek; start: string; end: string; label?: string }[]): EventInput[] {
  return blocks.map((b) => ({
    id: `block-${b.id}`,
    start: toDateTime(b.day, b.start),
    end: toDateTime(b.day, b.end),
    display: "background",
    classNames: ["block-event"],
    title: `<div class="block-label"><i class="bi bi-slash-circle"></i> ${escapeHtml(b.label || "Bloqueado")}</div>`,
  }));
}

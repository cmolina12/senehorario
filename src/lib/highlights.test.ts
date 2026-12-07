import { describe, expect, it } from "vitest";
import { optionHighlights, optionSummary } from "./highlights";
import { scheduleStats } from "./preferences";
import type { DayOfWeek, ScheduledSection } from "./types";

const section = (nrc: string, meetings: [DayOfWeek, string, string][], availableSeats = 20): ScheduledSection => ({
  nrc,
  sectionId: nrc,
  term: "202710",
  ptrm: "1",
  campus: "",
  meetings: meetings.map(([day, start, end]) => ({ day, start: `${start}:00`, end: `${end}:00`, location: "" })),
  professors: [],
  availableSeats,
  totalSeats: 30,
  attrs: [],
  courseCode: `C${nrc}`,
});

// Two days, no gaps, early.
const compact = [section("1", [["MONDAY", "07:00", "09:00"]]), section("2", [["TUESDAY", "07:00", "09:00"]])];
// One day with a gap, late.
const oneDay = [section("3", [["MONDAY", "10:00", "11:00"], ["MONDAY", "16:00", "18:00"]])];

describe("optionHighlights", () => {
  it("names the option that wins each criterion", () => {
    const hl = optionHighlights([compact, oneDay].map(scheduleStats));
    const labels = (i: number) => hl.find((h) => h.index === i)?.labels ?? [];
    expect(labels(0)).toEqual(expect.arrayContaining(["Menos huecos", "Sales más temprano"]));
    expect(labels(1)).toEqual(expect.arrayContaining(["Menos días", "Empiezas más tarde"]));
  });

  it("skips criteria where every option is the same, and single options", () => {
    const hl = optionHighlights([compact, compact].map(scheduleStats));
    expect(hl).toEqual([]);
    expect(optionHighlights([scheduleStats(compact)])).toEqual([]);
  });
});

describe("optionSummary", () => {
  it("gives days, gaps and hours as stats", () => {
    expect(optionSummary(oneDay, scheduleStats(oneDay))).toEqual({
      stats: [
        { value: "1 día", label: "a la semana" },
        { value: "5 h", label: "de huecos" },
        { value: "10:00–18:00", label: "de clase" },
      ],
      notes: [],
    });
  });

  it("names free weekdays and notes 6:30 classes, nearly full sections and single-class days", () => {
    const week = [
      section("4", [["MONDAY", "06:30", "07:50"], ["WEDNESDAY", "08:00", "09:20"]]),
      section("5", [["TUESDAY", "10:00", "11:20"]], 2),
    ];
    const { stats, notes } = optionSummary(week, scheduleStats(week));
    expect(stats[0]).toEqual({ value: "3 días", label: "jue y vie libres" });
    expect(stats[1]).toEqual({ value: "Sin huecos", label: "entre clases" });
    expect(notes).toEqual([
      { icon: "bi-alarm", text: "Un día con clase a las 6:30", warn: true },
      { icon: "bi-people", text: "C5 sección 5 solo tiene 2 cupos", warn: true },
      { icon: "bi-1-circle", text: "3 días con una sola clase" },
    ]);
  });
});

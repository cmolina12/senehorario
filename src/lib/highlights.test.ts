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
  it("describes the week and the tightest section", () => {
    expect(optionSummary(oneDay, scheduleStats(oneDay))).toEqual([
      "Vas 1 día a la universidad.",
      "5 h de huecos entre clases en la semana.",
      "Empiezas desde las 10:00 y terminas a más tardar a las 18:00.",
      "Todas tus secciones tienen al menos 20 cupos libres.",
    ]);
  });

  it("names free weekdays and warns about nearly full sections", () => {
    const week = [
      section("4", [["MONDAY", "08:00", "09:30"], ["WEDNESDAY", "08:00", "09:30"]]),
      section("5", [["TUESDAY", "10:00", "11:30"]], 2),
    ];
    const lines = optionSummary(week, scheduleStats(week));
    expect(lines[0]).toBe("Vas 3 días a la universidad, con jueves y viernes libres.");
    expect(lines[1]).toBe("Sin huecos entre clases.");
    expect(lines).toContain("3 días con una sola clase.");
    expect(lines.at(-1)).toBe("Ojo: C5 sección 5 solo tiene 2 cupos.");
  });
});

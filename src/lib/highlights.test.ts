import { describe, expect, it } from "vitest";
import { optionHighlights, optionSummary, programSeatNote } from "./highlights";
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

describe("programSeatNote", () => {
  const a = section("1", [["MONDAY", "08:00", "09:20"]]);
  const b = section("2", [["TUESDAY", "08:00", "09:20"]]);
  const quota = (code: string, available: number) => ({ code, name: code, max: 10, enrolled: 10 - available, available });
  const ECON = { level: "" as const, faculty: "", programs: [{ code: "ECON", name: "Economia" }] };

  it("says nothing until the student marks a program", () => {
    expect(programSeatNote([a], { "202710-1": [quota("OTRO", 1)] }, { level: "", faculty: "", programs: [] })).toBeNull();
  });

  it("does not guess exclusions or fallback groups from a level alone", () => {
    const profile = { ...ECON, programs: [], level: "pregrado" as const };
    for (const groups of [[quota("MEDI", 5)], [quota("MEDI", 5), quota("OTRO", 1)]]) {
      expect(programSeatNote([a], { "202710-1": groups }, profile)).toBeNull();
    }
  });

  it("keeps the full section visible alongside a different program warning", () => {
    const week = [{ ...a, availableSeats: 0 }, b];
    const note = programSeatNote(week, { "202710-2": [quota("ECON", 1)] }, ECON);
    expect(optionSummary(week, scheduleStats(week), note).notes.map((n) => n.text)).toEqual(expect.arrayContaining([
      "C1 sección 1 no tiene cupos", "C2 sección 2 solo tiene 1 cupo para tu programa",
    ]));
  });

  it("counts only the seats the student can use", () => {
    const quotas = { "202710-1": [quota("ECON", 8), quota("OTRO", 1)], "202710-2": [quota("MEDI", 5), quota("OTRO", 2)] };
    // Their own group in C1 has 8, but C2 only leaves 2 for everyone outside Medicina.
    expect(programSeatNote([a, b], quotas, ECON)?.text).toBe("C2 sección 2 solo tiene 2 cupos para tu programa");
  });

  it("warns when a section takes only other programs", () => {
    expect(programSeatNote([a], { "202710-1": [quota("MEDI", 5)] }, ECON)?.text).toBe("C1 sección 1 no recibe a tu programa");
  });

  it("stays quiet when seats are fine or the section reserves nothing", () => {
    expect(programSeatNote([a, b], { "202710-1": [quota("ECON", 8)], "202710-2": [] }, ECON)).toBeNull();
  });
});

it("keeps untimed options without awarding them a time advantage", async () => {
  const { findBestSchedules } = await import("./schedule-search");
  const untimed = section("4", []);
  const known = compact[0];
  const stats = [scheduleStats([untimed]), scheduleStats([known])];
  expect(optionHighlights(stats).some((h) => h.index === 0)).toBe(false);
  expect(optionSummary([untimed], stats[0]).notes[0].text).toMatch(/sin horario/);
  for (const mode of ["default", "earlyEnd", "fewestDays", "fewestGaps", "lateStart"] as const) {
    expect(findBestSchedules([[untimed, known]], { mode, limit: 1 }).schedules).toEqual([[known]]);
  }
  expect(findBestSchedules([[untimed]], { mode: "default" }).schedules).toEqual([[untimed]]);
});

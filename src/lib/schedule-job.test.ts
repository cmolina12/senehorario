import { describe, expect, it } from "vitest";
import { optionsOf, runScheduleJob } from "./schedule-job";
import type { DayOfWeek, ScheduledSection } from "./types";

/** An 80-minute class. */
const section = (courseCode: string, nrc: string, day: DayOfWeek, start: string, ptrm = "1"): ScheduledSection => ({
  courseCode,
  nrc,
  sectionId: nrc.slice(-1),
  term: "202710",
  ptrm,
  campus: "CAMPUS PRINCIPAL",
  meetings: [{ day, start: `${start}:00`, end: END[start], location: "" }],
  professors: [],
  availableSeats: 10,
  totalSeats: 30,
  attrs: [],
});

const END: Record<string, string> = { "06:30": "07:50:00", "09:30": "10:50:00" };

const job = (candidates: ScheduledSection[][]) => ({ candidates, meta: {}, mode: "default" as const, budgetMs: 1000 });

describe("runScheduleJob", () => {
  it("returns options made of the page's own section objects, best first", () => {
    const a = [section("A", "1", "MONDAY", "06:30"), section("A", "2", "MONDAY", "09:30")];
    const b = [section("B", "3", "TUESDAY", "09:30")];
    const result = runScheduleJob(job([a, b]));
    expect(result).toMatchObject({ complete: true, more: false, reason: null });
    const options = optionsOf(result, [a, b]);
    // The 6:30 class costs more, so the 9:30 section comes first.
    expect(options).toEqual([[a[1], b[0]], [a[0], b[0]]]);
    expect(options[0][0]).toBe(a[1]);
  });

  it("merges options that differ only in an 8A or 8B section", () => {
    const a = [section("A", "1", "MONDAY", "09:30", "8A"), section("A", "2", "MONDAY", "09:30", "8B")];
    const b = [section("B", "3", "TUESDAY", "09:30")];
    const options = optionsOf(runScheduleJob(job([a, b])), [a, b]);
    expect(options).toHaveLength(1);
    expect(options[0].map((s) => s.nrc).sort()).toEqual(["1", "2", "3"]);
  });

  it("explains why there are no options", () => {
    const a = [section("A", "1", "MONDAY", "09:30")];
    const b = [section("B", "2", "MONDAY", "09:30")];
    const result = runScheduleJob(job([a, b]));
    expect(result.options).toEqual([]);
    expect(result.reason).toEqual({ kind: "pairs", pairs: [[0, 1]] });
  });
});

it("never combines cycles that overlap on an actual date", () => {
  const halves = ["8A", "8B"].map((cycle) => section("A", cycle, "MONDAY", "09:30", cycle));
  for (const s of halves) Object.assign(s.meetings[0], { startDate: "2027-02-01", endDate: "2027-02-08" });
  expect(runScheduleJob(job([halves])).options).toHaveLength(2);
});

it("does not diagnose a clash when the budget expires before the first valid option", () => {
  const input = job([[section("A", "1", "MONDAY", "09:30")]]);
  expect(runScheduleJob({ ...input, budgetMs: 0 })).toMatchObject({ complete: false, options: [], reason: null });
  expect(runScheduleJob(input).options).toHaveLength(1);
});

describe("each criterion's best option", () => {
  const days: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY"];
  const at = (code: string, nrc: string, day: DayOfWeek, hour: number, availableSeats = 10): ScheduledSection => {
    const s = section(code, nrc, day, "09:30");
    const h = String(hour).padStart(2, "0");
    return { ...s, availableSeats, meetings: [{ day, start: `${h}:00:00`, end: `${h}:50:00`, location: "" }] };
  };
  // 7^4 = 2,401 combinations, more than the 2,000 kept. Starting at 14:00 every day is the last one by earlyEnd.
  const candidates = days.map((day, d) => [8, 9, 10, 11, 12, 13, 14].map((h) => at(`C${d}`, `${d}${h}`, day, h)));
  const startsAt = (option: ScheduledSection[]) => Math.min(...option.map((s) => parseInt(s.meetings[0].start)));
  const run = (slots: ScheduledSection[][]) => {
    const result = runScheduleJob({ candidates: slots, meta: {}, mode: "earlyEnd", budgetMs: 20_000 });
    return { result, options: optionsOf(result, slots) };
  };

  it("is among the options even when the chosen order would drop it", () => {
    const { result, options } = run(candidates);
    expect(result).toMatchObject({ more: true, complete: true });
    expect(options.some((o) => startsAt(o) === 14)).toBe(true);
    expect(new Set(options.map((o) => o.map((s) => s.nrc).join())).size).toBe(options.length);
  });

  it("is looked for among sections with seats", () => {
    const full = candidates.map((list) => list.map((s) => (s.meetings[0].start.startsWith("14") ? { ...s, availableSeats: 0 } : s)));
    const open = run(full).options.filter((o) => o.every((s) => s.availableSeats > 0));
    expect(Math.max(...open.map(startsAt))).toBe(13);
  });
});

import { describe, expect, it } from "vitest";
import { companionMismatch } from "./companions";
import { SORT_OPTIONS, compareStats, scheduleStats, sortSchedules, type SortMode } from "./preferences";
import { findBestSchedules } from "./schedule-search";
import { generateAllSchedules } from "./scheduler";
import type { DayOfWeek, Meeting, Section } from "./types";

const DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const STARTS = ["06:30", "08:00", "09:30", "11:00", "12:30", "14:00", "15:30", "17:00", "18:30"];

/** Small deterministic PRNG so failures can be reproduced. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;

function randomSection(rand: () => number, nrc: string, sectionId: string): Section {
  const ptrm = rand() < 0.2 ? (rand() < 0.5 ? "8A" : "8B") : "1";
  const [startDate, endDate] =
    ptrm === "8A" ? ["2027-01-25", "2027-03-20"] : ptrm === "8B" ? ["2027-03-23", "2027-05-22"] : ["2027-01-25", "2027-05-22"];
  const meetings: Meeting[] = [];
  const count = 1 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const [h, m] = STARTS[Math.floor(rand() * STARTS.length)].split(":").map(Number);
    const start = h * 60 + m;
    const length = rand() < 0.3 ? 50 : 80;
    // Some meetings are a two-week rotation, which the stats leave out of the regular week.
    const short = rand() < 0.1;
    meetings.push({
      day: DAYS[Math.floor(rand() * DAYS.length)],
      start: hhmm(start),
      end: hhmm(start + length),
      location: "",
      startDate,
      endDate: short ? startDate.replace(/-25$/, "-31") : endDate,
    });
  }
  return {
    nrc,
    sectionId,
    term: "202710",
    ptrm,
    campus: "CAMPUS PRINCIPAL",
    meetings,
    professors: [],
    availableSeats: Math.floor(rand() * 6),
    totalSeats: 30,
    attrs: [],
  };
}

/** Courses of 1–7 sections; the last one is a companion of the first (sections A1, B1… vs A, B…). */
function randomCandidates(seed: number) {
  const rand = rng(seed);
  const courses = 2 + Math.floor(rand() * 4);
  const candidates: (Section & { courseCode: string })[][] = [];
  for (let c = 0; c < courses; c++) {
    const size = 1 + Math.floor(rand() * 7);
    candidates.push(
      Array.from({ length: size }, (_, i) => ({
        ...randomSection(rand, `${c}${i}`, String.fromCharCode(65 + i)),
        courseCode: `C${c}`,
      })),
    );
  }
  const main = candidates[0];
  candidates.push(
    Array.from({ length: 3 }, (_, i) => ({
      ...randomSection(rand, `x${i}`, `${main[i % main.length].sectionId}1`),
      courseCode: "C0C",
    })),
  );
  const mainIds = main.map((s) => s.sectionId);
  type S = (typeof candidates)[number][number];
  const incompatible = (a: S, b: S) =>
    a.courseCode === "C0" && b.courseCode === "C0C"
      ? companionMismatch(a.sectionId, b.sectionId, mainIds)
      : b.courseCode === "C0" && a.courseCode === "C0C"
        ? companionMismatch(b.sectionId, a.sectionId, mainIds)
        : false;
  return { candidates, incompatible };
}

const modes = SORT_OPTIONS.map((o) => o.value);
const statsOf = (schedules: Section[][]) => schedules.map((s) => scheduleStats(s));

describe("findBestSchedules", () => {
  it("returns the same options as trying every combination, best first", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { candidates, incompatible } = randomCandidates(seed);
      const all = generateAllSchedules(candidates, Infinity, incompatible);
      for (const mode of modes) {
        const found = findBestSchedules(candidates, { mode, incompatible, limit: Infinity });
        expect(found.complete).toBe(true);
        expect(found.more).toBe(false);
        expect(new Set(found.schedules.map((s) => s.map((x) => x.nrc).join()))).toEqual(
          new Set(all.map((s) => s.map((x) => x.nrc).join())),
        );
      }
    }
  });

  it("keeps the best `limit` options for every sort order (the bound never drops a better one)", () => {
    for (let seed = 1; seed <= 150; seed++) {
      const { candidates, incompatible } = randomCandidates(seed);
      const all = generateAllSchedules(candidates, Infinity, incompatible);
      for (const mode of modes) {
        const cmp = compareStats(mode as SortMode);
        const expected = statsOf(sortSchedules(all, mode).slice(0, 5));
        const found = findBestSchedules(candidates, { mode, incompatible, limit: 5 });
        const got = statsOf(found.schedules);
        expect(got.length, `seed ${seed} ${mode}`).toBe(expected.length);
        // Ties can pick different options, but each position must sort the same.
        got.forEach((s, i) => expect(cmp(s, expected[i]), `seed ${seed} ${mode} #${i}`).toBe(0));
        if (all.length > 5) expect(found.more).toBe(true);
        if (all.length < 5) expect(found.more).toBe(false);
      }
    }
  });

  it("keeps each option's sections in the candidates' order", () => {
    const { candidates, incompatible } = randomCandidates(7);
    const [first] = findBestSchedules(candidates, { mode: "default", incompatible }).schedules;
    expect(first.map((s) => s.courseCode)).toEqual(candidates.map((c) => c[0].courseCode));
  });

  it("stops during compatibility checks when preparation uses the budget", () => {
    const list = Array.from({ length: 50 }, (_, i) => ({ ...randomSection(rng(i), String(i), "1"), meetings: [] }));
    let pairs = 0;
    const result = findBestSchedules([list, list], {
      mode: "default",
      budgetMs: 1,
      now: () => pairs,
      incompatible: () => { pairs++; return false; },
    });
    expect(pairs).toBeLessThan(list.length ** 2);
    expect(result).toMatchObject({ complete: false, more: true, steps: 0, schedules: [] });
  });

  it("stops at the step budget and reports what it found so far", () => {
    let seed = 1;
    while (generateAllSchedules(randomCandidates(seed).candidates, Infinity, randomCandidates(seed).incompatible).length < 10) seed++;
    const { candidates, incompatible } = randomCandidates(seed);
    const all = generateAllSchedules(candidates, Infinity, incompatible);
    const found = findBestSchedules(candidates, { mode: "default", incompatible, maxSteps: 3 });
    expect(found.complete).toBe(false);
    expect(found.more).toBe(true);
    expect(found.schedules.length).toBeLessThan(all.length);
  });

  it("finds nothing when a course has no candidates or everything clashes", () => {
    const a = randomCandidates(1).candidates[0];
    expect(findBestSchedules([a, []], { mode: "default" }).schedules).toEqual([]);
    const clash = { ...a[0], meetings: a[0].meetings };
    const result = findBestSchedules([[a[0]], [{ ...clash, nrc: "other" }]], { mode: "default" });
    expect(result).toMatchObject({ schedules: [], complete: true, more: false });
  });
});

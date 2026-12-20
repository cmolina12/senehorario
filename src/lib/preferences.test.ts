import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  activeFilterCount,
  scheduleStats,
  sectionConflict,
  gapCost,
  recommendedScore,
  sortSchedules,
  toPreferences,
  type Preferences,
} from "./preferences";
import type { DayOfWeek, Section } from "./types";

const section = (nrc: string, meetings: [DayOfWeek, string, string][], availableSeats = 1): Section => ({
  nrc,
  sectionId: nrc,
  term: "202710",
  ptrm: "1",
  campus: "",
  meetings: meetings.map(([day, start, end]) => ({ day, start: `${start}:00`, end: `${end}:00`, location: "" })),
  professors: [],
  availableSeats,
  totalSeats: 1,
  attrs: [],
});

const prefs = (p: Partial<Preferences>): Preferences => ({ ...DEFAULT_PREFERENCES, ...p });

describe("sectionConflict", () => {
  const s = section("1", [["MONDAY", "07:00", "08:20"], ["FRIDAY", "15:30", "16:50"]]);

  it("allows a section when nothing is set", () => {
    expect(sectionConflict(s, DEFAULT_PREFERENCES)).toBeNull();
  });

  it("rejects early starts, late ends, free days and blocked time", () => {
    expect(sectionConflict(s, prefs({ earliestStart: "08:00" }))).toBe("hora de inicio");
    expect(sectionConflict(s, prefs({ latestEnd: "16:00" }))).toBe("hora de salida");
    expect(sectionConflict(s, prefs({ freeDays: ["FRIDAY"] }))).toBe("día libre");
    expect(
      sectionConflict(s, prefs({ blocks: [{ id: "a", day: "MONDAY", start: "08:00", end: "09:00" }] })),
    ).toBe("bloque");
  });

  it("allows classes that end exactly when a block starts", () => {
    expect(
      sectionConflict(s, prefs({ blocks: [{ id: "a", day: "MONDAY", start: "08:20", end: "09:00" }] })),
    ).toBeNull();
  });
});

describe("scheduleStats", () => {
  it("counts days and the gaps between classes (merging overlaps)", () => {
    const stats = scheduleStats([
      section("1", [["MONDAY", "07:00", "08:20"], ["WEDNESDAY", "07:00", "08:20"]]),
      section("2", [["MONDAY", "10:00", "11:20"]]),
      section("3", [["MONDAY", "10:30", "12:00"]]),
    ]);
    expect(stats.days).toBe(2);
    expect(stats.gapMinutes).toBe(100); // 08:20 → 10:00 on Monday
    expect(stats.earliestStart).toBe(7 * 60);
    expect(stats.latestEnd).toBe(12 * 60);
  });

  // MMBA4401-style: an 8A class and an 8B class on the same day never meet.
  it("doesn't count the short walk between back-to-back classes as a gap", () => {
    const backToBack = [section("a", [["MONDAY", "06:30", "07:50"]]), section("b", [["MONDAY", "08:00", "09:20"]])];
    expect(scheduleStats(backToBack).gapMinutes).toBe(0);
  });

  it("measures the 8A and 8B weeks apart and counts the busier one", () => {
    const half = (nrc: string, ptrm: string, meetings: [DayOfWeek, string, string][]) => ({
      ...section(nrc, meetings),
      ptrm,
    });
    const stats = scheduleStats([
      half("1", "8A", [["THURSDAY", "07:00", "08:20"]]),
      half("2", "8B", [["THURSDAY", "11:00", "12:20"], ["FRIDAY", "07:00", "08:20"]]),
      section("3", [["MONDAY", "09:00", "10:20"]]),
    ]);
    expect(stats.gapMinutes).toBe(0); // not 08:20 → 11:00
    expect(stats.days).toBe(3); // the 8B week: Monday, Thursday, Friday
    expect(stats.earliestStart).toBe(7 * 60);
    expect(stats.latestEnd).toBe(12 * 60 + 20);
  });

  // MEDI3406C 2026-20 sec. 7: Mon–Wed 7:00–15:50, but only for three weeks.
  it("leaves out meetings that only run for a few weeks", () => {
    const rotation = section("4", [["MONDAY", "07:00", "15:50"], ["WEDNESDAY", "07:00", "15:50"]]);
    rotation.meetings = rotation.meetings.map((m) => ({ ...m, startDate: "2026-09-21", endDate: "2026-10-07" }));
    const weekly = section("5", [["TUESDAY", "09:30", "10:50"]]);
    weekly.meetings = weekly.meetings.map((m) => ({ ...m, startDate: "2026-08-04", endDate: "2026-11-24" }));
    const stats = scheduleStats([rotation, weekly]);
    expect(stats.days).toBe(1);
    expect(stats.earliestStart).toBe(9 * 60 + 30);
  });

  it("keeps short meetings when the whole option is that short (intersemestral)", () => {
    const short = section("6", [["MONDAY", "08:00", "10:00"], ["TUESDAY", "08:00", "10:00"]]);
    short.meetings = short.meetings.map((m) => ({ ...m, startDate: "2026-06-08", endDate: "2026-06-26" }));
    expect(scheduleStats([short]).days).toBe(2);
  });
});

describe("sortSchedules", () => {
  const compact = [section("a", [["MONDAY", "08:00", "10:00"]])];
  const spread = [section("b", [["MONDAY", "08:00", "09:00"]]), section("c", [["TUESDAY", "15:00", "16:00"]])];
  const gappy = [section("d", [["MONDAY", "10:00", "11:00"], ["MONDAY", "15:00", "16:00"]])];

  it("recommends the option with the least inconvenient week by default", () => {
    expect(sortSchedules([spread, compact], "default")).toEqual([compact, spread]);
    expect(sortSchedules([compact, compact], "default")).toEqual([compact, compact]);
  });

  it("orders by gaps, days, start and end", () => {
    expect(sortSchedules([gappy, compact], "fewestGaps")[0]).toBe(compact);
    expect(sortSchedules([spread, compact], "fewestDays")[0]).toBe(compact);
    expect(sortSchedules([compact, gappy], "lateStart")[0]).toBe(gappy);
    expect(sortSchedules([gappy, compact], "earlyEnd")[0]).toBe(compact);
  });

  it("orders by the fullest section's free seats, then total free seats", () => {
    const tight = [section("e", [], 50), section("f", [], 2)]; // min 2
    const even = [section("g", [], 20), section("h", [], 20)]; // min 20, total 40
    const evenMore = [section("i", [], 20), section("j", [], 30)]; // min 20, total 50
    expect(sortSchedules([tight, even, evenMore], "mostSeats")).toEqual([evenMore, even, tight]);
  });
});

describe("toPreferences", () => {
  it("normalizes stored data and drops invalid blocks", () => {
    const p = toPreferences({
      sort: "fewestDays",
      earliestStart: "8:00",
      latestEnd: "18:00",
      freeDays: ["FRIDAY", 3],
      blocks: [
        { day: "MONDAY", start: "12:00", end: "13:00" },
        { day: "TUESDAY", start: "14:00", end: "13:00" },
      ],
    });
    expect(p.sort).toBe("fewestDays");
    expect(p.earliestStart).toBeNull();
    expect(p.latestEnd).toBe("18:00");
    expect(p.freeDays).toEqual(["FRIDAY"]);
    expect(p.blocks).toEqual([{ id: "block-0", day: "MONDAY", start: "12:00", end: "13:00" }]);
    expect(activeFilterCount(p)).toBe(3);
    expect(toPreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });
});

describe("Recomendado", () => {
  const DAYS: Record<string, DayOfWeek> = { L: "MONDAY", M: "TUESDAY", I: "WEDNESDAY", J: "THURSDAY", V: "FRIDAY" };
  const pad = (n: number) => String(n).padStart(2, "0");
  // week("LI 8:00", "M 12:30/50"): one section per spec, 80 minutes unless "/50".
  const week = (...specs: string[]) =>
    specs.map((spec, i) => {
      const [days, time] = spec.split(" ");
      const [hm, len = "80"] = time.split("/");
      const [h, m] = hm.split(":").map(Number);
      const end = h * 60 + m + Number(len);
      return section(
        String(i),
        [...days].map((d) => [DAYS[d], `${pad(h)}:${pad(m)}`, `${pad(Math.floor(end / 60))}:${pad(end % 60)}`]),
        20,
      );
    });
  const score = (sections: Section[]) => recommendedScore(scheduleStats(sections));

  // The same student every time: 5 courses of 2 x 80 minutes plus a 50-minute lab.
  const WEEKS = {
    compacto: week("LI 8:00", "LI 9:30", "LI 11:00", "MJ 9:30", "MJ 11:00", "M 12:30/50"),
    tresDiasViernesLab: week("LI 8:00", "LI 9:30", "LI 11:00", "LI 14:00", "LI 15:30", "V 8:00/50"),
    almuerzoLargo: week("LI 9:30", "LI 11:00", "LI 14:00", "MJ 9:30", "MJ 11:00", "M 12:30/50"),
    dosSeisYMedia: week("LI 6:30", "LI 8:00", "LI 9:30", "MJ 9:30", "MJ 11:00", "M 12:30/50"),
    sinAlmuerzo: week("LI 9:30", "LI 11:00", "LI 12:30", "LI 14:00", "MJ 11:00", "M 12:30/50"),
    nocturno: week("LI 14:00", "LI 15:30", "LI 17:00", "LI 18:30", "MJ 17:00", "M 18:30/50"),
    cincoDias: week("LI 9:30", "LI 11:00", "MJ 9:30", "MJ 11:00", "LV 14:00", "J 12:30/50"),
  };

  it("counts single-class days, 6:30 days and days without lunch", () => {
    const s = scheduleStats(WEEKS.tresDiasViernesLab);
    expect([s.days, s.singleClassDays, s.earlyDays, s.lunchlessDays]).toEqual([3, 1, 0, 0]);
    expect(scheduleStats(WEEKS.dosSeisYMedia).earlyDays).toBe(2);
    expect(scheduleStats(WEEKS.sinAlmuerzo).lunchlessDays).toBe(2);
  });

  it("doesn't count a meeting the catalog lists twice as two classes", () => {
    const twice = [section("a", [["FRIDAY", "10:00", "10:50"], ["FRIDAY", "10:00", "10:50"]])];
    expect(scheduleStats(twice).singleClassDays).toBe(1);
  });

  it("prices long gaps below several short ones, and never less for a longer gap", () => {
    expect(gapCost(10)).toBe(0);
    expect(gapCost(40) * 2).toBeGreaterThan(gapCost(100));
    for (let g = 16; g < 400; g++) expect(gapCost(g + 1)).toBeGreaterThanOrEqual(gapCost(g));
  });

  it("ranks the example weeks", () => {
    const names = Object.keys(WEEKS) as (keyof typeof WEEKS)[];
    const ranked = sortSchedules(Object.values(WEEKS), "default").map((w) => {
      const name = names.find((n) => WEEKS[n] === w)!;
      return `${name} ${score(w)}`;
    });
    expect(ranked).toEqual([
      "compacto 600",
      "tresDiasViernesLab 674",
      "almuerzoLargo 734",
      "dosSeisYMedia 780",
      "sinAlmuerzo 780",
      "nocturno 810",
      "cincoDias 907",
    ]);
  });

  it("puts options with a full section last, and nearly full ones a little lower", () => {
    const full = week("LI 8:00").map((s) => ({ ...s, availableSeats: 0 }));
    expect(sortSchedules([full, WEEKS.cincoDias], "default")[0]).toBe(WEEKS.cincoDias);
    const tight = WEEKS.compacto.map((s, i) => ({ ...s, availableSeats: i === 0 ? 2 : 20 }));
    expect(score(tight) - score(WEEKS.compacto)).toBe(60);
  });
});

it("enforces hard constraints for dated sessions without counting them every week", () => {
  const exam = { day: "SATURDAY" as const, start: "07:00", end: "09:00", location: "", startDate: "2027-02-06", endDate: "2027-02-06" };
  const s = { ...section("1", []), sessions: [exam] };
  expect(sectionConflict(s, prefs({ freeDays: ["SATURDAY"] }))).toBe("día libre");
  expect(sectionConflict(s, prefs({ blocks: [{ ...exam, id: "work" }] }))).toBe("bloque");
  expect(sectionConflict(s, prefs({ earliestStart: "08:00" }))).toBe("hora de inicio");
  expect(scheduleStats([s]).days).toBe(0);
});

// Daily check that the Uniandes catalog still answers the way our parser
// expects, and that the live site's search works. Runs from
// .github/workflows/catalog-check.yml, not with the unit tests, because it
// calls the real catalog (`npm run check:catalog`).

import { describe, expect, it } from "vitest";
import { PROFESSORS_BASE } from "@/lib/professors";
import { getCBUCourses, searchCourses } from "@/lib/uniandes";

const SITE = process.env.SITE_URL ?? "https://senehorario.cmolina.xyz";

const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

describe("catalog", () => {
  it("finds multi-word searches", async () => {
    const { courses } = await searchCourses("proyecto de grado");
    expect(courses.length).toBeGreaterThanOrEqual(5);
    for (const c of courses) expect(normalize(c.title)).toMatch(/PROYECTO.*GRADO/);
  });

  it("finds a course by code with sections we can schedule", async () => {
    const { courses } = await searchCourses("ISIS1221");
    const course = courses.find((c) => c.code === "ISIS1221");
    expect(course, "ISIS1221 not found").toBeDefined();
    const sections = course!.sections;
    expect(sections.length).toBeGreaterThan(0);
    for (const s of sections) {
      expect(s.nrc).toMatch(/^\d+$/);
      expect(s.term).toMatch(/^\d{6}$/);
      expect(Number.isFinite(s.availableSeats) && Number.isFinite(s.totalSeats)).toBe(true);
    }
    // Schedule rows still parse into weekly meetings with times.
    const meetings = sections.flatMap((s) => s.meetings);
    expect(meetings.length).toBeGreaterThan(0);
    for (const m of meetings) {
      expect(m.start).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      expect(m.end > m.start).toBe(true);
    }
    expect(sections.some((s) => s.professors.length > 0)).toBe(true);
  });

  it("lists CBUs", async () => {
    const cbus = await getCBUCourses();
    expect(cbus.length).toBeGreaterThanOrEqual(10);
  });
});

describe("live site", () => {
  it("searches through its API", async () => {
    const res = await fetch(`${SITE}/api/courses?q=${encodeURIComponent("biologia celular")}`);
    expect(res.status).toBe(200);
    const courses = (await res.json()) as { code: string }[];
    expect(courses.some((c) => c.code.startsWith("MBIO"))).toBe(true);
  });

  it("serves the planner", async () => {
    const res = await fetch(`${SITE}/planning`);
    expect(res.status).toBe(200);
  });
});

// /api/profesor tells real profiles from missing ones by status code, so a
// "not found" page served with 200 would send every link to the wrong place.
describe("Los Estudiantes", () => {
  it("answers 404 for a missing professor and 200 for a real one", async () => {
    const head = (slug: string) => fetch(PROFESSORS_BASE + slug, { method: "HEAD" }).then((r) => r.status);
    expect(await head("zzzq-senehorario-check")).toBe(404);
    expect(await head("andres-medaglia-gonzalez")).toBe(200);
  });
});

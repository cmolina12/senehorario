import { describe, expect, it } from "vitest";
import { isClosedSection, seatLevel, splitCourseCode } from "./format";

describe("seatLevel", () => {
  it("is full only when no seats are left", () => {
    expect(seatLevel({ availableSeats: 0, totalSeats: 29 })).toBe("full");
    expect(seatLevel({ availableSeats: 1, totalSeats: 42 })).toBe("low");
    expect(seatLevel({ availableSeats: 14, totalSeats: 29 })).toBe("low");
    expect(seatLevel({ availableSeats: 16, totalSeats: 29 })).toBe("available");
  });

  it("treats sections without a seat count as full", () => {
    expect(seatLevel({ availableSeats: 0, totalSeats: 0 })).toBe("full");
    expect(seatLevel({ availableSeats: -2, totalSeats: 30 })).toBe("full");
  });
});

describe("isClosedSection", () => {
  it("spots sections the catalog marks as closed", () => {
    expect(isClosedSection({ notes: "Sección cerrada. El proceso de inscripción se hace a través de sisinfo.uniandes.edu.co" })).toBe(true);
    expect(isClosedSection({ notes: "Curso únicamente válido para estudiantes MISIS. Sección cerrada. El proceso…" })).toBe(true);
    expect(isClosedSection({ notes: "Inscribir al mismo tiempo o antes el curso DISO1000" })).toBe(false);
    expect(isClosedSection({})).toBe(false);
  });
});

describe("splitCourseCode", () => {
  it("splits a course into what Banner's search asks for", () => {
    expect(splitCourseCode("ISIS3007")).toEqual({ subject: "ISIS", number: "3007" });
    expect(splitCourseCode("MBIO1100C")).toEqual({ subject: "MBIO", number: "1100C" });
  });
});

import { describe, expect, it } from "vitest";
import { companionKind, companionMismatch, familyOf, mainCodeOf, sectionsMismatch } from "./companions";
import type { Course } from "./types";

const course = (code: string): Course => ({ code, title: code, credits: 0, sections: [] });

describe("companion courses", () => {
  it("recognizes complementarias, labs and trabajo asistido, but not medicine rotations", () => {
    expect(mainCodeOf("ECON2107C")).toBe("ECON2107");
    expect(mainCodeOf("BIOL2204L")).toBe("BIOL2204");
    expect(mainCodeOf("DATA1001T")).toBe("DATA1001");
    expect(mainCodeOf("FISI1518P")).toBe("FISI1518");
    expect(mainCodeOf("ECON2107")).toBeNull();
    expect(mainCodeOf("MEDI3416F")).toBeNull();
    expect(mainCodeOf("MEDI3406C")).toBeNull();
    expect(companionKind("IBIO2340L")?.name).toBe("laboratorio");
    expect(companionKind("ECON2107C")?.the).toBe("la complementaria");
    expect(companionKind("ISIS1221")).toBeNull();
  });

  it("finds the family of a main course or a companion", () => {
    const results = [course("ECON2107"), course("ECON2107C"), course("ECON21070"), course("ECON1001C")];
    expect(familyOf("ECON2107", results).map((c) => c.code)).toEqual(["ECON2107", "ECON2107C"]);
    expect(familyOf("ECON2107C", results).map((c) => c.code)).toEqual(["ECON2107", "ECON2107C"]);
  });

  it("pairs lettered main sections with their numbered companion sections", () => {
    // ECON2107 A–H with ECON2107C A1–H3.
    expect(companionMismatch("A", "A2")).toBe(false);
    expect(companionMismatch("A", "B1")).toBe(true);
    // IELE1002 A–D with IELE1002L 1–6: any lab goes.
    expect(companionMismatch("A", "4")).toBe(false);
    // ADES4000 sec. 3 with ADES4000C A3: the main isn't lettered.
    expect(companionMismatch("3", "A3")).toBe(false);
    // QUIM1303 only has A, so its companion B1 goes with it.
    expect(companionMismatch("A", "B1", ["A"])).toBe(false);
    expect(companionMismatch("A", "B1", ["A", "B"])).toBe(true);
  });

  it("checks scheduled sections in either order and ignores unrelated courses", () => {
    const meta = { ECON2107: { title: "", credits: 3, sectionIds: ["A", "B"] } };
    const main = { courseCode: "ECON2107", sectionId: "A" };
    expect(sectionsMismatch(main, { courseCode: "ECON2107C", sectionId: "B1" }, meta)).toBe(true);
    expect(sectionsMismatch({ courseCode: "ECON2107C", sectionId: "B1" }, main, meta)).toBe(true);
    expect(sectionsMismatch(main, { courseCode: "ECON2107C", sectionId: "A3" }, meta)).toBe(false);
    expect(sectionsMismatch(main, { courseCode: "MATE1203C", sectionId: "B1" }, meta)).toBe(false);
  });
});

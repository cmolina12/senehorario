import { describe, expect, it } from "vitest";
import {
  OTHER_PROGRAMS,
  programName,
  quotaForMe,
  quotaKey,
  quotaLabel,
  toggleMyProgram,
  toMyPrograms,
  type ProgramQuota,
} from "./reservations";

const q = (code: string, available: number, max = available): ProgramQuota => ({ code, name: code, max, enrolled: max - available, available });
// ECON1001 section 78452 for 2027-10, as the catalog splits it.
const econ = [q("ECON", 20, 50), q("EDIR", 3), q("GOBI", 10), q(OTHER_PROGRAMS, 3, 7)];
const ECON = { code: "ECON", name: "Economia" };
const GOBI = { code: "GOBI", name: "Gobierno" };
const ISIS = { code: "ISIS", name: "Sistemas" };

describe("quotaForMe", () => {
  it("is null when the section reserves nothing", () => {
    expect(quotaForMe([], [ECON])).toBeNull();
  });

  it("uses the student's own group", () => {
    expect(quotaForMe(econ, [ECON])?.code).toBe("ECON");
  });

  it("falls back to otros programas for everyone else, or when nothing is marked", () => {
    expect(quotaForMe(econ, [ISIS])?.code).toBe(OTHER_PROGRAMS);
    expect(quotaForMe(econ, [])?.code).toBe(OTHER_PROGRAMS);
  });

  it("with doble programa, takes the group with more free seats", () => {
    expect(quotaForMe(econ, [GOBI, ECON])?.code).toBe("ECON");
  });

  it("is null when only listed programs may enroll", () => {
    expect(quotaForMe([q("MEDI", 30)], [ISIS])).toBeNull();
  });
});

describe("faculty and level groups", () => {
  // MISW4101 section 1 for 2027-10: 10 seats for any magíster in Ingeniería,
  // 15 for ISIS, and none for everyone else.
  const misw: ProgramQuota[] = [
    { ...q(OTHER_PROGRAMS, 10), name: "OTRO", faculty: "INGENIERÍA", level: "MAGISTER" },
    { ...q("ISIS", 15), name: "ING. DE SISTEMAS Y COMPUTACION" },
    { ...q(OTHER_PROGRAMS, 0), name: "OTROS PROGRAMAS" },
  ];

  it("names each group and keeps the two OTRO groups apart", () => {
    expect(misw.map(quotaLabel)).toEqual(["Maestrías de Ingeniería", "Ing. de sistemas y computacion", "Otros programas"]);
    expect(new Set(misw.map(quotaKey)).size).toBe(3);
  });

  it("never treats a faculty or level group as everyone else's", () => {
    expect(quotaForMe(misw, [ISIS])?.code).toBe("ISIS");
    // Not ISIS, and the everyone-else group has no seats.
    expect(quotaForMe(misw, [ECON])).toBeNull();
    expect(quotaForMe(misw, [])).toBeNull();
  });
});

describe("toggleMyProgram", () => {
  it("adds, removes, and keeps at most two", () => {
    expect(toggleMyProgram([], ECON)).toEqual([ECON]);
    expect(toggleMyProgram([ECON], ECON)).toEqual([]);
    expect(toggleMyProgram([ECON, GOBI], ISIS)).toEqual([GOBI, ISIS]);
  });
});

describe("toMyPrograms", () => {
  it("restores valid programs and drops the rest", () => {
    expect(toMyPrograms([ECON, { code: 1 }, { code: OTHER_PROGRAMS, name: "x" }])).toEqual([ECON]);
    expect(toMyPrograms("nope")).toEqual([]);
  });
});

describe("programName", () => {
  it("turns catalog capitals into a sentence", () => {
    expect(programName("GOBIERNO Y ASUNTOS PUBLICOS")).toBe("Gobierno y asuntos publicos");
  });
});

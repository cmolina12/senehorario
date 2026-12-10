import { describe, expect, it } from "vitest";
import {
  EMPTY_PROFILE,
  OTHER_PROGRAMS,
  programName,
  profileMissesBroad,
  quotaForMe,
  quotaKey,
  quotaLabel,
  toggleMyProgram,
  toProfile,
  type Profile,
  type ProgramQuota,
} from "./reservations";

const q = (code: string, available: number, max = available, extra: Partial<ProgramQuota> = {}): ProgramQuota => ({
  code,
  name: code,
  max,
  enrolled: max - available,
  available,
  ...extra,
});
const ECON = { code: "ECON", name: "Economia" };
const GOBI = { code: "GOBI", name: "Gobierno y asuntos publicos" };
const ISIS = { code: "ISIS", name: "Ingenieria de sistemas" };
const MBIT = { code: "MBIT", name: "Maestr.tecnolog.informac.negoc" };
const profile = (p: Partial<Profile>): Profile => ({ ...EMPTY_PROFILE, ...p });

// ECON1001 section 78452 for 2027-10, as the catalog splits it.
const econ = [q("ECON", 20, 50), q("EDIR", 3), q("GOBI", 10), q(OTHER_PROGRAMS, 3, 7, { name: "OTROS PROGRAMAS" })];
// MISW4101 section 1: any magíster in Ingeniería, ISIS, and none for everyone else.
const misw = [
  q(OTHER_PROGRAMS, 10, 10, { name: "OTRO", faculty: "INGENIERÍA", level: "MAGISTER" }),
  q("ISIS", 15, 15, { name: "ING. DE SISTEMAS Y COMPUTACION" }),
  q(OTHER_PROGRAMS, 0, 0, { name: "OTROS PROGRAMAS" }),
];

describe("quotaForMe by program", () => {
  it("is null when the section reserves nothing", () => {
    expect(quotaForMe([], profile({ programs: [ECON] }))).toBeNull();
  });

  it("uses the student's own group, or everyone else's", () => {
    expect(quotaForMe(econ, profile({ programs: [ECON] }))?.code).toBe("ECON");
    expect(quotaForMe(econ, profile({ programs: [ISIS] }))?.code).toBe(OTHER_PROGRAMS);
    expect(quotaForMe(econ, EMPTY_PROFILE)?.code).toBe(OTHER_PROGRAMS);
  });

  it("with doble programa, takes the group with more free seats", () => {
    expect(quotaForMe(econ, profile({ programs: [GOBI, ECON] }))?.code).toBe("ECON");
  });

  it("is null when only listed programs may enroll", () => {
    expect(quotaForMe([q("MEDI", 30)], profile({ programs: [ISIS] }))).toBeNull();
  });

  it("matches master's groups (M-ISIS) for master's students and master's programs", () => {
    const masters = [q("M-ISIS", 5), q("M-MBIT", 4), q(OTHER_PROGRAMS, 2, 2, { name: "OTROS PROGRAMAS" })];
    expect(quotaForMe(masters, profile({ level: "maestria", programs: [ISIS] }))?.code).toBe("M-ISIS");
    expect(quotaForMe(masters, profile({ programs: [MBIT] }))?.code).toBe("M-MBIT");
    // An undergraduate in ISIS is not in the master's group.
    expect(quotaForMe(masters, profile({ level: "pregrado", programs: [ISIS] }))?.code).toBe(OTHER_PROGRAMS);
  });
});

describe("quotaForMe by faculty and level", () => {
  it("names each group and keeps the two OTRO groups apart", () => {
    expect(misw.map(quotaLabel)).toEqual(["Maestrías de Ingeniería", "Ing. de sistemas y computacion", "Otros programas"]);
    expect(new Set(misw.map(quotaKey)).size).toBe(3);
  });

  it("takes a faculty and level group only when both match", () => {
    expect(quotaForMe(misw, profile({ level: "maestria", faculty: "ingenieria" }))?.faculty).toBe("INGENIERÍA");
    expect(quotaForMe(misw, profile({ level: "pregrado", faculty: "ingenieria" }))).toBeNull();
    expect(quotaForMe(misw, profile({ level: "maestria", faculty: "derecho" }))).toBeNull();
  });

  it("prefers the student's own program over a broad group", () => {
    expect(quotaForMe(misw, profile({ level: "maestria", faculty: "ingenieria", programs: [ISIS] }))?.code).toBe("ISIS");
  });

  it("knows when the profile can't tell", () => {
    expect(profileMissesBroad(misw, profile({ programs: [ECON] }))).toBe(true);
    expect(profileMissesBroad(misw, profile({ level: "maestria", faculty: "ingenieria" }))).toBe(false);
    expect(profileMissesBroad(econ, EMPTY_PROFILE)).toBe(false);
  });
});

describe("toggleMyProgram", () => {
  it("adds, removes, and keeps at most two", () => {
    expect(toggleMyProgram([], ECON)).toEqual([ECON]);
    expect(toggleMyProgram([ECON], ECON)).toEqual([]);
    expect(toggleMyProgram([ECON, GOBI], ISIS)).toEqual([GOBI, ISIS]);
  });
});

describe("toProfile", () => {
  it("restores valid values and drops the rest", () => {
    expect(toProfile({ level: "maestria", faculty: "luna", programs: [ECON, { code: 1 }, { code: OTHER_PROGRAMS, name: "x" }] })).toEqual({
      level: "maestria",
      faculty: "",
      programs: [ECON],
    });
    expect(toProfile("nope")).toEqual(EMPTY_PROFILE);
  });
});

describe("programName", () => {
  it("turns catalog capitals into a sentence", () => {
    expect(programName("GOBIERNO Y ASUNTOS PUBLICOS")).toBe("Gobierno y asuntos publicos");
  });
});

import { describe, expect, it } from "vitest";
import { parseRequirement, parseRequirements, toRestriction, type Requirement } from "./prerequisites";

// Real entries from the catalog for 2027-10.
const MATE1214 = {
  code: " (MATE 1203 O MATE 1204 O MATE 1212) ",
  descr: " (CÁLCULO DIFERENCIAL O CÁLCULO DIFERENCIAL (HONORES) O MATEMÁTICAS 1 (BIO-MED)) ",
};
const IIND2106 = {
  code: " (   (MATE 1214 O MATE 1215) Y (MATE 1105 O MATE 1106)   ) O (DATA 1002 Y MATE 1203) ",
  descr:
    " (  (CÁLCULO INTEGRAL-ECUAC.DIFEREN O CALC. INTEGR-ECUAC.DIFER (HON)) Y (ALGEBRA LINEAL 1 O ALGEBRA LINEAL 1 (HONORES))  ) O (APLICACIONES CIENCIA DE DATOS Y CÁLCULO DIFERENCIAL) ",
};

const codes = (r: Requirement | null): unknown =>
  !r ? null : r.kind === "course" ? r.code : { [r.kind]: r.items.map(codes) };

describe("parseRequirement", () => {
  it("reads a list of alternatives with their names, parentheses in names included", () => {
    const r = parseRequirement(MATE1214);
    expect(codes(r)).toEqual({ any: ["MATE1203", "MATE1204", "MATE1212"] });
    expect(r?.kind === "any" && r.items.map((x) => x.kind === "course" && x.name)).toEqual([
      "Cálculo diferencial",
      "Cálculo diferencial (honores)",
      "Matemáticas 1 (bio-med)",
    ]);
  });

  it("reads nested Y and O", () => {
    expect(codes(parseRequirement(IIND2106))).toEqual({
      any: [{ all: [{ any: ["MATE1214", "MATE1215"] }, { any: ["MATE1105", "MATE1106"] }] }, { all: ["DATA1002", "MATE1203"] }],
    });
  });

  it("gives Y precedence over O without parentheses", () => {
    expect(codes(parseRequirement({ code: "ISIS 1221 O ISIS 1225 Y MATE 1203", descr: "" }))).toEqual({
      any: ["ISIS1221", { all: ["ISIS1225", "MATE1203"] }],
    });
  });

  it("keeps codes when the names don't line up", () => {
    const r = parseRequirement({ code: "ISIS 1221 Y ISIS 1225", descr: "SOLO UN NOMBRE" });
    expect(codes(r)).toEqual({ all: ["ISIS1221", "ISIS1225"] });
    expect(r?.kind === "all" && r.items.every((x) => x.kind === "course" && !x.name)).toBe(true);
  });

  it("gives up on anything it can't read", () => {
    expect(parseRequirement({ code: "MATE 1203 O", descr: "" })).toBeNull();
    expect(parseRequirement({ code: "(MATE 1203", descr: "" })).toBeNull();
    expect(parseRequirement({ code: "Nota mínima 3.5 en MATE 1203", descr: "" })).toBeNull();
  });
});

describe("parseRequirements", () => {
  it("is null with nothing to show, and joins several entries with Y", () => {
    expect(parseRequirements([])).toBeNull();
    expect(codes(parseRequirements([MATE1214, { code: "ISIS 1221", descr: "INTRO" }]))).toEqual({
      all: [{ any: ["MATE1203", "MATE1204", "MATE1212"] }, "ISIS1221"],
    });
  });
});

describe("toRestriction", () => {
  it("reads who the section is for", () => {
    expect(toRestriction({ type: "NIVEL", ind: "INCLUYE(SOLO)", desc: ["PREGRADO"] })).toEqual({
      label: "Nivel",
      only: true,
      values: ["Pregrado"],
    });
    expect(toRestriction({ type: "PROGRAMA", ind: "EXCLUYE", desc: ["MEDICINA"] })?.only).toBe(false);
    expect(toRestriction({ type: "C_ESTUDIO", ind: "INCLUYE(SOLO)", desc: ["ECONOMIA"] })?.label).toBe("Programa");
  });
});

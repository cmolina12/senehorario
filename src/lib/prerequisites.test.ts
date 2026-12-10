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

// IIND4101: courses mixed with English, reading and exam requirement codes.
const IIND4101 = {
  code: " (   (IIND 2103 O IIND 2501 O IELE 3006) Y (MATE 1208 O MATE 1207) Y (   (FISI 1028 Y FISI 1029) O FISI 1528) Y (LENG 2999 O LENG 1103 O LENG 1156 O LENG 3001 O INGL4  O ENGL7  O INLE4  O INLE5  O RLEC1  O RLEN1 ) Y (LITE 1611 O LENG 1512 O LITE 1622 O ESCR 1102)   ) O DOMA1  O EXDO1  ",
  descr:
    " (  (PRINCIPIOS OPTIMIZACIÓN O MODELADO EN OPTIMIZACIÓN O OPTIMIZACIÓN) Y (CÁLCULO VECTORIAL (HONORES) O CÁLCULO VECTORIAL) Y (  (FÍSICA II Y FÍSICA EXPERIMENTAL II) O FÍSICA II) Y (REQUISITO LECTURA INGLÉS O INGLÉS 3 O ENGLISH 06 O REQUISITO C1 LENG. PRIN. O INGL4 O ENGL7 O INLE4 O INLE5 O RLEC1 O RLEN1) Y (ESPAÑOL O ESCRITURA UNIVERSITARIA II O ESCRITURA UNIVERSITARIA II O ESCRITURA UNIVERSITARIA II)  ) O DOMA1 O EXDO1",
};

describe("parseRequirement", () => {
  it("reads requirement codes like INGL4 next to courses", () => {
    const r = parseRequirement(IIND4101);
    expect(r?.kind).toBe("any");
    expect(r?.kind === "any" && r.items.map((x) => (x.kind === "course" ? x.code : x.kind))).toEqual(["all", "DOMA1", "EXDO1"]);
    const english = r?.kind === "any" && r.items[0].kind === "all" ? r.items[0].items[3] : null;
    expect(english?.kind === "any" && english.items.map((x) => x.kind === "course" && [x.code, x.name ?? null])).toEqual([
      ["LENG2999", "Requisito lectura inglés"],
      ["LENG1103", "Inglés 3"],
      ["LENG1156", "English 06"],
      ["LENG3001", "Requisito c1 leng. prin."],
      ["INGL4", null],
      ["ENGL7", null],
      ["INLE4", null],
      ["INLE5", null],
      ["RLEC1", null],
      ["RLEN1", null],
    ]);
  });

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

  it("pairs names that contain Y or O themselves, using the expression's structure", () => {
    // ECON3222 for 2027-10.
    const r = parseRequirement({
      code: "(ECON 2211 O ECON 2221) Y (MATE 2509 O IIND 2107) Y MATE 2711",
      descr: "(INTRODUCCIÓN MACRO CON TALLER O INTRODUCCIÓN A LA MACRO) Y (ESTADÍSTICA (ECONOMÍA) O PROBABILIDAD Y ESTADÍSTICA II) Y MÉTODOS MATEM. PARA ECONO.",
    });
    const named = (x: Requirement): string[] => (x.kind === "course" ? [`${x.code} ${x.name}`] : x.items.flatMap(named));
    expect(named(r!)).toEqual([
      "ECON2211 Introducción macro con taller",
      "ECON2221 Introducción a la macro",
      "MATE2509 Estadística (economía)",
      "IIND2107 Probabilidad y estadística II",
      "MATE2711 Métodos matem. para econo.",
    ]);
  });

  it("leaves names out when the description could be read two ways", () => {
    const r = parseRequirement({ code: "BIOL 1300 Y BIOL 2205", descr: "PRÁCTICAS Y LAB Y BIOLOGÍA" });
    expect(r?.kind === "all" && r.items.every((x) => x.kind === "course" && !x.name)).toBe(true);
  });

  it("reads starred codes and old three-digit course numbers", () => {
    const r = parseRequirement({ code: "DERE 303 O DERE 3801 O FISI 3515* O LENG 1156*", descr: "" });
    expect(r?.kind === "any" && r.items.map((x) => x.kind === "course" && [x.code, !!x.starred])).toEqual([
      ["DERE303", false],
      ["DERE3801", false],
      ["FISI3515", true],
      ["LENG1156", true],
    ]);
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

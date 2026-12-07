import { describe, expect, it } from "vitest";
import { nameParts, professorSearchUrl, professorSlugCandidates, slugify } from "./professors";
import { professorUrl } from "./format";

describe("professorSlugCandidates", () => {
  it("tries the full name first, then shorter forms", () => {
    expect(professorSlugCandidates("ANDRES LEONARDO MEDAGLIA GONZALEZ")).toEqual([
      "andres-leonardo-medaglia-gonzalez",
      "andres-medaglia-gonzalez",
      "leonardo-medaglia-gonzalez",
      "andres-medaglia",
      "leonardo-medaglia",
    ]);
    expect(professorSlugCandidates("FELIPE GUHL NANNETTI")).toEqual(["felipe-guhl-nannetti", "felipe-guhl"]);
    expect(professorSlugCandidates("BOGDAN NITESCU")).toEqual(["bogdan-nitescu"]);
  });

  it("keeps surname particles together", () => {
    expect(professorSlugCandidates("JAVIER ALONSO BAENA DEL VALLE")).toContain("javier-baena-del-valle");
    expect(professorSlugCandidates("MARIA ROSA BRITO DE QUIROZ")[0]).toBe("maria-rosa-brito-de-quiroz");
  });

  it("handles three given names", () => {
    expect(professorSlugCandidates("NICOLAS JUAN CAMILO AGUILAR FORERO").slice(0, 3)).toEqual([
      "nicolas-juan-camilo-aguilar-forero",
      "nicolas-aguilar-forero",
      "nicolas-juan-aguilar-forero",
    ]);
  });

  it("strips accents and punctuation", () => {
    expect(slugify("  Sebastián MONTAÑO  O'Neil ")).toBe("sebastian-montano-oneil");
  });

  it("returns nothing for an empty name", () => {
    expect(professorSlugCandidates("  ")).toEqual([]);
  });
});

describe("professor links", () => {
  it("point at our resolver", () => {
    expect(professorUrl("EDGAR EDUARDO ROSALES ROSERO")).toBe("/api/profesor?n=EDGAR%20EDUARDO%20ROSALES%20ROSERO");
  });

  it("fall back to a site search", () => {
    expect(professorSearchUrl("Juan Pérez")).toContain(encodeURIComponent("site:losestudiantes.com/uniandes/professors Juan Pérez"));
  });
});

describe("nameParts", () => {
  it("attaches particles to the next word", () => {
    expect(nameParts("BAENA DEL VALLE JAVIER ALONSO")).toEqual(["BAENA", "DEL VALLE", "JAVIER", "ALONSO"]);
    expect(nameParts("GOMEZ PEREZ MARIA DE LOS ANGELES")).toEqual(["GOMEZ", "PEREZ", "MARIA", "DE LOS ANGELES"]);
    expect(nameParts("PEREZ DE")).toEqual(["PEREZ", "DE"]);
  });
});

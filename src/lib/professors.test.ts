import { describe, expect, it } from "vitest";
import { professorSearchUrl, professorSlugCandidates, slugify } from "./professors";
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

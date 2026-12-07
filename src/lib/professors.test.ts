import { describe, expect, it } from "vitest";
import { nameParts, professorSearchUrl, professorSlug, slugify } from "./professors";
import { professorUrl } from "./format";

describe("nameParts", () => {
  it("attaches particles to the next word", () => {
    expect(nameParts("BAENA DEL VALLE JAVIER ALONSO")).toEqual(["BAENA", "DEL VALLE", "JAVIER", "ALONSO"]);
    expect(nameParts("GOMEZ PEREZ MARIA DE LOS ANGELES")).toEqual(["GOMEZ", "PEREZ", "MARIA", "DE LOS ANGELES"]);
    expect(nameParts("PEREZ DE")).toEqual(["PEREZ", "DE"]);
  });
});

describe("professorSlug", () => {
  it("guesses the first given name and both surnames", () => {
    expect(professorSlug("ANDRES LEONARDO MEDAGLIA GONZALEZ")).toBe("andres-medaglia-gonzalez");
    expect(professorSlug("NICOLAS JUAN CAMILO AGUILAR FORERO")).toBe("nicolas-aguilar-forero");
    expect(professorSlug("JAVIER ALONSO BAENA DEL VALLE")).toBe("javier-baena-del-valle");
    expect(professorSlug("FELIPE GUHL NANNETTI")).toBe("felipe-guhl-nannetti");
    expect(professorSlug("BOGDAN NITESCU")).toBe("bogdan-nitescu");
    expect(professorSlug("MARIA ISABEL SIERRA ROJAS")).toBe("maria-isabel-sierra-rojas");
    expect(professorSlug("JUAN PABLO CASTILLO GUTIERREZ")).toBe("juan-pablo-castillo-gutierrez");
  });

  it("strips accents and punctuation", () => {
    expect(slugify("  Sebastián MONTAÑO  O'Neil ")).toBe("sebastian-montano-oneil");
  });
});

describe("professor links", () => {
  it("link the profile and search as a fallback", () => {
    expect(professorUrl("ANDRES LEONARDO MEDAGLIA GONZALEZ")).toBe(
      "https://losestudiantes.com/uniandes/professors/andres-medaglia-gonzalez",
    );
    expect(professorSearchUrl(" Juan Pérez ")).toBe(
      `https://www.google.com/search?q=${encodeURIComponent("site:losestudiantes.com/uniandes/professors Juan Pérez")}`,
    );
  });
});

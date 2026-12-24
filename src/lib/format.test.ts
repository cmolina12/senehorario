import { describe, expect, it } from "vitest";
import { isClosedSection, minutesRange, seatLevel, sectionTitle, shortRange, timeLabel } from "./format";

/** Labels use non-breaking spaces; plain ones read better here. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");

describe("12-hour times", () => {
  it("labels a time, including noon and midnight", () => {
    expect(["00:00", "06:30:00", "12:00", "18:20:00"].map((t) => plain(timeLabel(t)))).toEqual([
      "12:00 a. m.",
      "6:30 a. m.",
      "12:00 p. m.",
      "6:20 p. m.",
    ]);
  });

  it("marks only the end of a class, unless that could be misread", () => {
    expect(plain(shortRange("06:30:00", "07:50:00"))).toBe("6:30–7:50 a. m.");
    expect(plain(shortRange("11:00:00", "12:20:00"))).toBe("11:00–12:20 p. m.");
    // "7:00–8:50 p. m." would read as an evening class.
    expect(plain(shortRange("07:00:00", "20:50:00"))).toBe("7:00 a. m.–8:50 p. m.");
  });

  it("marks both ends of a day that crosses noon", () => {
    expect(plain(minutesRange(480, 1100))).toBe("8:00 a. m.–6:20 p. m.");
    expect(plain(minutesRange(840, 1010))).toBe("2:00–4:50 p. m.");
  });
});

describe("sectionTitle", () => {
  const title = (courseTitle: string, ptrm = "8B") => sectionTitle({ courseTitle, ptrm });

  it("drops the cycle the catalog adds to half-semester titles", () => {
    expect(title("BIM PARA ARQUITECTOS (CICLO 1 DE 8 SEMANAS)")).toBe("Bim para Arquitectos");
    expect(title("PROYECTO DE LA MATERIA (CICLO 1 - 8 SEM)")).toBe("Proyecto de la Materia");
    expect(title("ETICA Y MEDIO AMBIENTE (EPSI - CICLO 1 DE 8 SEMANAS)")).toBe("Etica y Medio Ambiente (Epsi)");
  });

  it("leaves other titles alone", () => {
    expect(title("CICLO DE VIDA PROY. INFRAESTR.")).toBe("Ciclo de Vida Proy. Infraestr.");
    expect(title("TALLER (CICLO 1 DE 8 SEMANAS)", "1")).toBe("Taller (Ciclo 1 de 8 Semanas)");
  });
});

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


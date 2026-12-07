import { describe, expect, it } from "vitest";
import { seatLevel } from "./format";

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

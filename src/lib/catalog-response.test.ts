import { afterEach, expect, it, vi } from "vitest";
import { getCourseDetails, getDepartments, getReservations, searchCourses } from "./uniandes";
import { searchCourses as searchClient } from "./api";

afterEach(() => vi.unstubAllGlobals());

it("rejects error objects masquerading as successful catalog responses", async () => {
  const fetch = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(async () => Response.json({ error: "unavailable" }));
  vi.stubGlobal("fetch", fetch);
  await expect(searchCourses("ISIS")).rejects.toThrow();
  await expect(getReservations("202710", "1")).rejects.toThrow();
  await expect(getDepartments("202710")).rejects.toThrow();
  await expect(getCourseDetails("202710", "1", "1")).rejects.toThrow();
  for (const [, options] of fetch.mock.calls) expect(options.signal).toBeInstanceOf(AbortSignal);
});

it("clears failed client searches for retry and allows genuine empty lists", async () => {
  const fetch = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(async () => Response.json([]))
    .mockRejectedValueOnce(new DOMException("Timeout", "TimeoutError"));
  vi.stubGlobal("fetch", fetch);
  await expect(searchClient("ISIS")).rejects.toThrow("Timeout");
  expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  expect((await searchClient("ISIS")).courses).toEqual([]);
  expect((await searchCourses("ISIS")).courses).toEqual([]);
});

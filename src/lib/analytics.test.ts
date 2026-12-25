import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("analytics", () => {
  let analytics: typeof import("./analytics");

  beforeEach(async () => {
    vi.resetModules();
    analytics = await import("./analytics");
    vi.stubGlobal("location", new URL("https://example.com/planning?t=202710&c=MATE1203-36109"));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends the event and its page, without the shared plan in the address", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    analytics.track("nrc_copied", { scope: "all" });
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "nrc_copied", {
      scope: "all",
      page_location: "https://example.com/planning",
    });
  });

  it("does nothing where analytics isn't loaded", () => {
    vi.stubGlobal("window", {});
    expect(() => analytics.track("course_added", { course_count: 1 })).not.toThrow();
  });

  it("never lets a failing gtag reach the planner", () => {
    vi.stubGlobal("window", {
      gtag: () => {
        throw new Error("blocked");
      },
    });
    expect(() => analytics.track("course_added", { course_count: 1 })).not.toThrow();
  });

  it("trackOnce sends each event only the first time", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    analytics.trackOnce("schedule_found", { course_count: 2 });
    analytics.trackOnce("schedule_found", { course_count: 3 });
    analytics.trackOnce("schedule_failed", { reason: "clash" });
    expect(gtag.mock.calls.map(([, name, params]) => [name, params])).toMatchObject([
      ["schedule_found", { course_count: 2 }],
      ["schedule_failed", { reason: "clash" }],
    ]);
  });
});

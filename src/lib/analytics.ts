// What the site tells Google Analytics beyond page visits: that something
// happened, never which courses. Don't add course codes, NRCs, professors,
// search text or plan names here; /privacidad promises they aren't sent.

export interface AnalyticsEvents {
  /** A course entered the plan (not each extra section of it). */
  course_added: { course_count: number };
  /** The student's own changes led to a working schedule with two or more courses. */
  schedule_found: { course_count: number };
  /** The student's own changes left no working schedule. */
  schedule_failed: { reason: "clash" | "preferences" | "timeout" };
  nrc_copied: { scope: "one" | "all" };
  schedule_exported: { format: "image" | "calendar" };
  plan_shared: { method: "copied" | "sent" };
  shared_plan_opened: Record<string, never>;
}

declare global {
  interface Window {
    /** Only defined on the real site (see layout.tsx). */
    gtag?: (command: "event", name: string, params: object) => void;
  }
}

/**
 * Reports an event. Does nothing where analytics is off or blocked. The page
 * is named here because layout.tsx fixes it to the one the visit started on;
 * without the query string, which can carry a shared plan.
 */
export function track<E extends keyof AnalyticsEvents>(name: E, params: AnalyticsEvents[E]): void {
  try {
    window.gtag?.("event", name, { ...params, page_location: location.origin + location.pathname });
  } catch {
    // Analytics must never get in the way of the planner.
  }
}

const sent = new Set<keyof AnalyticsEvents>();

/** Like `track`, but at most once per page load, for things that repeat with every edit. */
export function trackOnce<E extends keyof AnalyticsEvents>(name: E, params: AnalyticsEvents[E]): void {
  if (sent.has(name)) return;
  sent.add(name);
  track(name, params);
}

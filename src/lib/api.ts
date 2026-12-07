// Browser-side client for this app's own API routes.

import type { Course } from "./types";

async function get(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request to ${url} failed with ${res.status}`);
  return res;
}

export interface SearchResult {
  courses: Course[];
  /** The catalog hit its row limit; a more specific search may show more. */
  truncated: boolean;
}

// Identical searches in flight at the same time (a plan's refresh and its
// companion check) share one request; nothing is kept after it settles.
const inFlight = new Map<string, Promise<SearchResult>>();

export function searchCourses(query: string, professor = ""): Promise<SearchResult> {
  const params = new URLSearchParams({ q: query });
  if (professor.trim()) params.set("professor", professor.trim());
  const url = `/api/courses?${params}`;
  let request = inFlight.get(url);
  if (!request) {
    request = get(url)
      .then(async (res) => ({
        courses: (await res.json()) as Course[],
        truncated: res.headers.get("X-Results-Truncated") === "1",
      }))
      .finally(() => inFlight.delete(url));
    inFlight.set(url, request);
  }
  return request;
}

export async function getCBUs(): Promise<Course[]> {
  return (await get("/api/courses/cbu")).json() as Promise<Course[]>;
}

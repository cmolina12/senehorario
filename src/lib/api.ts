// Browser-side client for this app's own API routes.

import { fitSourceKey, type FitSource } from "./fit-sources";
import { OTHER_PROGRAMS, type ProgramQuota } from "./reservations";
import type { Course } from "./types";

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(25_000) });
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

/** Courses for "Encajan": every CBU, every course with an attribute, or one department. */
export function getFitCourses(source: FitSource): Promise<SearchResult> {
  const key = fitSourceKey(source);
  const cached = fitCourses.get(key);
  if (cached && Date.now() - cached.at < 5 * 60 * 1000) return cached.request;
  const request = fetchFitCourses(source);
  fitCourses.set(key, { at: Date.now(), request });
  request.catch(() => fitCourses.delete(key));
  return request;
}

const fitCourses = new Map<string, { at: number; request: Promise<SearchResult> }>();

async function fetchFitCourses(source: FitSource): Promise<SearchResult> {
  if (source.kind === "cbu") return { courses: await getCBUs(), truncated: false };
  const params = new URLSearchParams(source.kind === "attr" ? { attr: source.code } : { department: source.code });
  const res = await get(`/api/courses/fit?${params}`);
  return { courses: (await res.json()) as Course[], truncated: res.headers.get("X-Results-Truncated") === "1" };
}

// Programs that show up in reserved seats but not in the department list
// (GOBI, EDIR…), so Preferencias can offer them once a class shows them.
const seenPrograms = new Map<string, string>();

/** Program codes and names seen in reserved seats this session. */
export const programsSeen = (): { code: string; name: string }[] =>
  [...seenPrograms].map(([code, name]) => ({ code, name }));

// Reserved seats move during registration: reuse an answer for a couple of
// minutes, so reopening a class or flipping options doesn't refetch it.
const RESERVATIONS_TTL = 2 * 60 * 1000;
const reservations = new Map<string, { at: number; request: Promise<ProgramQuota[]> }>();

/** How a section splits its seats between programs; [] when it reserves none. */
export function getReservations(term: string, nrc: string): Promise<ProgramQuota[]> {
  const key = `${term}-${nrc}`;
  const cached = reservations.get(key);
  if (cached && Date.now() - cached.at < RESERVATIONS_TTL) return cached.request;
  const request = get(`/api/reservations?${new URLSearchParams({ term, nrc })}`)
    .then((res) => res.json() as Promise<ProgramQuota[]>)
    .then((quotas) => {
      for (const q of quotas) if (q.code !== OTHER_PROGRAMS) seenPrograms.set(q.code, q.name);
      return quotas;
    });
  reservations.set(key, { at: Date.now(), request });
  request.catch(() => reservations.delete(key));
  return request;
}

const departments = new Map<string, Promise<{ code: string; name: string }[]>>();

/** Department names for the picker; kept for the session. */
export function getDepartments(term: string): Promise<{ code: string; name: string }[]> {
  let request = departments.get(term);
  if (!request) {
    request = get(`/api/departments?term=${term}`).then((res) => res.json() as Promise<{ code: string; name: string }[]>);
    departments.set(term, request);
    request.catch(() => departments.delete(term));
  }
  return request;
}

export interface CourseDetails {
  prereq: { code: string; descr: string }[];
  restr: { type?: string; ind?: string; desc?: string[] }[];
}

const details = new Map<string, Promise<CourseDetails>>();

/** A section's prerequisites and restrictions; kept for the session. */
export function getCourseDetails(term: string, ptrm: string, nrc: string): Promise<CourseDetails> {
  const key = `${term}-${ptrm}-${nrc}`;
  let request = details.get(key);
  if (!request) {
    request = get(`/api/course-details?${new URLSearchParams({ term, ptrm, nrc })}`).then((res) => res.json() as Promise<CourseDetails>);
    details.set(key, request);
    request.catch(() => details.delete(key));
  }
  return request;
}

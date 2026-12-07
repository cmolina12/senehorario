"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { familyOf, mainCodeOf } from "@/lib/companions";
import { coursesInTerm } from "@/lib/terms";
import type { Course } from "@/lib/types";

// A main course and its companions, by main code, for the whole session. The
// search for the main code also returns its companions (ECON2107C contains
// ECON2107), so one request per family is enough.
const families = new Map<string, Promise<Course[]>>();

function loadFamily(main: string): Promise<Course[]> {
  let family = families.get(main);
  if (!family) {
    family = api.searchCourses(main).then(({ courses }) => familyOf(main, courses));
    family.catch(() => families.delete(main)); // try again next time
    families.set(main, family);
  }
  return family;
}

/**
 * For each selected course, the courses of its family offered in `term` that
 * aren't selected: a main course's missing companions, or a companion's
 * missing main course.
 */
export function useCompanions(codes: string[], term: string | null): Record<string, Course[]> {
  const [loaded, setLoaded] = useState<Record<string, Course[]>>({});
  const key = codes.join(",");

  useEffect(() => {
    let cancelled = false;
    const mains = new Set(key.split(",").filter(Boolean).map((code) => mainCodeOf(code) ?? code));
    for (const main of mains) {
      loadFamily(main)
        .then((family) => {
          if (!cancelled) setLoaded((l) => (l[main] ? l : { ...l, [main]: family }));
        })
        .catch(() => {}); // the card just shows no note
    }
    return () => {
      cancelled = true;
    };
  }, [key]);

  const selected = new Set(codes);
  const missing: Record<string, Course[]> = {};
  for (const code of codes) {
    const main = mainCodeOf(code);
    const family = coursesInTerm(loaded[main ?? code] ?? [], term).filter((c) => !selected.has(c.code));
    const list = main ? family.filter((c) => c.code === main) : family.filter((c) => mainCodeOf(c.code) === code);
    if (list.length > 0) missing[code] = list;
  }
  return missing;
}

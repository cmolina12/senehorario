"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { fitSourceKey, type FitSource } from "@/lib/fit-sources";
import type { Course } from "@/lib/types";

type Entry = { courses: Course[]; truncated: boolean } | { error: string };

/**
 * Loads the courses "Encajan" looks through, once `enabled` becomes true.
 * Each source is fetched once and kept for the session, so switching back
 * and forth doesn't hit the catalog again.
 */
export function useFitCourses(source: FitSource, enabled: boolean) {
  const [loaded, setLoaded] = useState<Record<string, Entry>>({});
  const key = fitSourceKey(source);
  const entry = loaded[key];

  useEffect(() => {
    if (!enabled || entry) return;
    let cancelled = false;
    api
      .getFitCourses(source)
      .then((result) => !cancelled && setLoaded((l) => ({ ...l, [key]: result })))
      .catch(() => !cancelled && setLoaded((l) => ({ ...l, [key]: { error: "No pudimos cargar los cursos. Por favor, intenta de nuevo." } })));
    return () => {
      cancelled = true;
    };
    // `key` identifies the source; the object itself changes on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, entry]);

  const retry = () =>
    setLoaded((l) => {
      const rest = { ...l };
      delete rest[key];
      return rest;
    });

  return {
    courses: entry && "courses" in entry ? entry.courses : [],
    truncated: !!entry && "truncated" in entry && entry.truncated,
    loading: enabled && !entry,
    error: entry && "error" in entry ? entry.error : "",
    retry,
  };
}

export type FitCoursesState = ReturnType<typeof useFitCourses>;

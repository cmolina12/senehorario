"use client";

import { useEffect, useState } from "react";
import { useCatalogRevision } from "./useCatalogRevision";
import * as api from "@/lib/api";
import { fitSourceKey, type FitSource } from "@/lib/fit-sources";
import type { Course } from "@/lib/types";

type Entry = { courses: Course[]; truncated: boolean } | { error: string };

/** The API caches results for each source and shares in-flight requests. */
export function useFitCourses(source: FitSource, enabled: boolean, verifiedAt: Date | null) {
  const [loaded, setLoaded] = useState<{ key: string; entry: Entry } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const revision = useCatalogRevision();
  const key = fitSourceKey(source);
  const entry = loaded?.key === key ? loaded.entry : null;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    api
      .getFitCourses(source)
      .then((result) => !cancelled && setLoaded({ key, entry: result }))
      .catch(() => !cancelled && setLoaded({ key, entry: { error: "No pudimos cargar los cursos. Por favor, intenta de nuevo." } }));
    return () => {
      cancelled = true;
    };
    // `key` identifies the source; the object itself changes on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, attempt, revision, verifiedAt]);

  const retry = () => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  };

  return {
    courses: entry && "courses" in entry ? entry.courses : [],
    truncated: !!entry && "truncated" in entry && entry.truncated,
    loading: enabled && !entry,
    error: entry && "error" in entry ? entry.error : "",
    retry,
  };
}

export type FitCoursesState = ReturnType<typeof useFitCourses>;

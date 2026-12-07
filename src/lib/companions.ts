// Companion courses: a complementaria, lab or trabajo asistido listed under the
// main course's code plus a letter (ECON2107 → ECON2107C, BIOL2204L,
// DATA1001T, FISI1518P). They carry no credits, are registered separately in
// Banner, and often a main section has its own companion sections.

import type { Course, SelectedMeta } from "./types";

// Medicine's lettered codes (MEDI3416F, MEDI3416U…) are alternative rotation
// sites, not classes taken alongside the main course.
const COMPANION = /^((?!MEDI)[A-Z]{4}\d{4})([CLTP])$/;

const KINDS: Record<string, { name: string; the: string }> = {
  C: { name: "complementaria", the: "la complementaria" },
  L: { name: "laboratorio", the: "el laboratorio" },
  T: { name: "trabajo asistido", the: "el trabajo asistido" },
  P: { name: "complementaria y laboratorio", the: "la complementaria y laboratorio" },
};

/** "ECON2107C" -> "ECON2107"; null when the code isn't a companion. */
export function mainCodeOf(code: string): string | null {
  return COMPANION.exec(code)?.[1] ?? null;
}

/** "ECON2107C" -> { name: "complementaria", the: "la complementaria" }; null when the code isn't a companion. */
export function companionKind(code: string): { name: string; the: string } | null {
  const letter = COMPANION.exec(code)?.[2];
  return letter ? KINDS[letter] : null;
}

/** The main course and its companions among `courses` (e.g. a search for the main code). */
export function familyOf(code: string, courses: Course[]): Course[] {
  const main = mainCodeOf(code) ?? code;
  return courses.filter((c) => c.code === main || mainCodeOf(c.code) === main);
}

/**
 * Whether a companion section can't go with a main section. When the main
 * course names its sections with letters (A, B…) and the companion's are that
 * letter plus a number (A1, A2…), each companion section belongs to its
 * letter: ECON2107 sec. A goes with ECON2107C A1–A3 only. A companion section
 * whose letter has no main section (QUIM1303C B1 when QUIM1303 only has A)
 * goes with any. `mainIds` are all the main course's sections, when known.
 */
export function companionMismatch(mainId: string, companionId: string, mainIds?: string[]): boolean {
  const main = mainId.trim();
  const letter = /^([A-Z]+)\d+$/.exec(companionId.trim())?.[1];
  if (!letter || !/^[A-Z]+$/.test(main)) return false;
  if (mainIds && !mainIds.some((id) => id.trim() === letter)) return false;
  return letter !== main;
}

type Placed = { courseCode: string; sectionId: string };

/** `companionMismatch` for two scheduled sections of any courses. */
export function sectionsMismatch(a: Placed, b: Placed, meta: SelectedMeta): boolean {
  const [main, companion] =
    mainCodeOf(b.courseCode) === a.courseCode ? [a, b] : mainCodeOf(a.courseCode) === b.courseCode ? [b, a] : [];
  return !!main && companionMismatch(main.sectionId, companion!.sectionId, meta[main.courseCode]?.sectionIds);
}

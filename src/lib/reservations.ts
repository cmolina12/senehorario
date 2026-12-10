// Seats a section reserves, as Banner splits them. A group can be for one
// program (ECON), for any program of a faculty and/or level (any magíster in
// Ingeniería), or for everyone else. Banner knows each student's program and
// takes their seat from the group they belong to.

export interface ProgramQuota {
  code: string; // "ECON", or OTHER_PROGRAMS when the group isn't for one program
  name: string; // "ECONOMIA"
  /** Faculty name when the group is limited to one, e.g. "INGENIERÍA". */
  faculty?: string;
  /** Level name when the group is limited to one, e.g. "MAGISTER". */
  level?: string;
  max: number;
  enrolled: number;
  available: number;
}

export const OTHER_PROGRAMS = "OTRO";

/** A program the student marked as theirs, kept in this browser only. */
export interface MyProgram {
  code: string;
  name: string;
}

/** Doble programa is common; more than two is rare enough to not clutter. */
export const MAX_MY_PROGRAMS = 2;

/** Marks or unmarks a program; a third one replaces the oldest. */
export function toggleMyProgram(mine: MyProgram[], program: MyProgram): MyProgram[] {
  if (mine.some((p) => p.code === program.code)) return mine.filter((p) => p.code !== program.code);
  return [...mine, program].slice(-MAX_MY_PROGRAMS);
}

/** The group for anyone not covered by another: no program, faculty or level. */
export const isEveryoneElse = (q: ProgramQuota) => q.code === OTHER_PROGRAMS && !q.faculty && !q.level;

/** A group for a whole faculty or level rather than one program. */
export const isBroadGroup = (q: ProgramQuota) => q.code === OTHER_PROGRAMS && !isEveryoneElse(q);

/** Two groups can share a code (OTRO), so the key includes faculty and level. */
export const quotaKey = (q: ProgramQuota) => `${q.code}|${q.faculty ?? ""}|${q.level ?? ""}`;

// Catalog levels as a plural noun: "MAGISTER" -> "Maestrías".
const LEVELS: Record<string, string> = {
  PREGRADO: "Pregrados",
  MAGISTER: "Maestrías",
  MAESTRIA: "Maestrías",
  ESPECIALIZACION: "Especializaciones",
  DOCTORADO: "Doctorados",
};

/** "Economia", "Maestrías de Ingeniería", "Otros programas". */
export function quotaLabel(q: ProgramQuota): string {
  if (isEveryoneElse(q)) return "Otros programas";
  if (q.code !== OTHER_PROGRAMS) return programName(q.name);
  const level = q.level ? (LEVELS[q.level.toUpperCase()] ?? `Programas de ${q.level.toLowerCase()}`) : "Programas";
  return q.faculty ? `${level} de ${programName(q.faculty)}` : level;
}

/**
 * The group the student's seat would come from: one of their programs (the one
 * with the most free seats, since with doble programa we can't tell which Banner
 * uses) or the one for everyone else. Groups for a whole faculty or level can't
 * be matched, because we don't know the student's faculty or level. Null when
 * the section reserves nothing, or when nobody outside the listed groups fits.
 */
export function quotaForMe(quotas: ProgramQuota[], mine: MyProgram[]): ProgramQuota | null {
  if (quotas.length === 0) return null;
  const own = quotas.filter((q) => q.code !== OTHER_PROGRAMS && mine.some((p) => p.code === q.code));
  if (own.length > 0) return own.reduce((a, b) => (b.available > a.available ? b : a));
  const rest = quotas.find(isEveryoneElse);
  return rest && rest.max > 0 ? rest : null;
}

/** "ECONOMIA" -> "Economía"-style display: the catalog sends names in capitals without accents. */
export function programName(name: string): string {
  const lower = name.toLowerCase().replace(/\s+/g, " ").trim();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Restores saved programs, ignoring anything malformed. */
export function toMyPrograms(data: unknown): MyProgram[] {
  if (!Array.isArray(data)) return [];
  return data
    .filter((p): p is MyProgram => !!p && typeof p.code === "string" && typeof p.name === "string" && p.code !== OTHER_PROGRAMS)
    .slice(-MAX_MY_PROGRAMS);
}

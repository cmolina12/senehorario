// Seats a section reserves for specific programs, as Banner splits them.
// Banner knows each student's program and takes their seat from the matching
// group; everyone else uses the "otros programas" group.

export interface ProgramQuota {
  code: string; // "ECON", or OTHER_PROGRAMS for everyone else
  name: string; // "Economía"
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

/**
 * The group the student's seat would come from: one of their programs (the one
 * with the most free seats, since with doble programa we can't tell which Banner
 * uses) or "otros programas". Null when the section reserves nothing, or when it
 * has no group they can use.
 */
export function quotaForMe(quotas: ProgramQuota[], mine: MyProgram[]): ProgramQuota | null {
  if (quotas.length === 0) return null;
  const own = quotas.filter((q) => mine.some((p) => p.code === q.code));
  if (own.length > 0) return own.reduce((a, b) => (b.available > a.available ? b : a));
  return quotas.find((q) => q.code === OTHER_PROGRAMS) ?? null;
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

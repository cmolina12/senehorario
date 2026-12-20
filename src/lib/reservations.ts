// Seats a section reserves, as Banner splits them. A group can be for one
// program (ECON, or M-ISIS for the master's), for any program of a faculty
// and/or level (any magíster in Ingeniería), or for everyone else. Banner knows
// each student's program and takes their seat from the group they belong to.

export interface ProgramQuota {
  code: string; // "ECON", "M-ISIS", or OTHER_PROGRAMS when the group isn't for one program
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

/** A program the student says is theirs. */
export interface MyProgram {
  code: string;
  name: string;
}

export type Level = "" | "pregrado" | "maestria" | "especializacion" | "doctorado";

/**
 * What the student tells us about themselves, kept in this browser only, to
 * work out which reserved group their seat comes from. Every part is optional.
 */
export interface Profile {
  level: Level;
  /** A key of FACULTIES, or "". */
  faculty: string;
  programs: MyProgram[];
}

export const EMPTY_PROFILE: Profile = { level: "", faculty: "", programs: [] };

export const LEVELS: { value: Exclude<Level, "">; label: string; plural: string; catalog: RegExp }[] = [
  { value: "pregrado", label: "Pregrado", plural: "Pregrados", catalog: /^pregrado/ },
  { value: "maestria", label: "Maestría", plural: "Maestrías", catalog: /^(magister|maestria)/ },
  { value: "especializacion", label: "Especialización", plural: "Especializaciones", catalog: /^especializacion/ },
  { value: "doctorado", label: "Doctorado", plural: "Doctorados", catalog: /^doctorado/ },
];

/** Uniandes faculties and schools, matched against the catalog's names by keyword. */
export const FACULTIES: { value: string; label: string; catalog: RegExp }[] = [
  { value: "administracion", label: "Administración", catalog: /administracion/ },
  { value: "arquitectura", label: "Arquitectura y Diseño", catalog: /arquitectura|diseno/ },
  { value: "artes", label: "Artes y Humanidades", catalog: /artes|humanidades/ },
  { value: "ciencias", label: "Ciencias", catalog: /^ciencias$|^facultad de ciencias$/ },
  { value: "sociales", label: "Ciencias Sociales", catalog: /sociales/ },
  { value: "derecho", label: "Derecho", catalog: /derecho/ },
  { value: "economia", label: "Economía", catalog: /economia/ },
  { value: "educacion", label: "Educación", catalog: /educacion/ },
  { value: "ingenieria", label: "Ingeniería", catalog: /ingenieria/ },
  { value: "medicina", label: "Medicina", catalog: /medicina/ },
  { value: "gobierno", label: "Escuela de Gobierno", catalog: /gobierno/ },
  { value: "cider", label: "CIDER", catalog: /cider|desarrollo/ },
];

/** Doble programa is common; more than two is rare enough to not clutter. */
export const MAX_MY_PROGRAMS = 2;

/** Lower case without accents or dots, for comparing catalog text. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();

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

/** "Economia", "Maestrías de Ingeniería", "Otros programas". */
export function quotaLabel(q: ProgramQuota): string {
  if (isEveryoneElse(q)) return "Otros programas";
  if (q.code !== OTHER_PROGRAMS) return programName(q.name);
  const level = q.level ? (LEVELS.find((l) => l.catalog.test(fold(q.level!)))?.plural ?? `Programas de ${q.level.toLowerCase()}`) : "Programas";
  return q.faculty ? `${level} de ${programName(q.faculty)}` : level;
}

/**
 * Whether a group is for one of the student's programs. Master's groups use
 * "M-" + the department code (M-ISIS), so a master's student who picked ISIS,
 * or anyone who picked a master's program like MBIT, matches M-ISIS or M-MBIT.
 */
export function isMyProgram(code: string, profile: Profile): boolean {
  return profile.programs.some(
    (p) => code === p.code || (code === `M-${p.code}` && (profile.level === "maestria" || /^maest/i.test(p.name))),
  );
}

/** Whether a faculty or level group takes the student: every limit it sets must match. */
function fitsBroadGroup(q: ProgramQuota, profile: Profile): boolean {
  if (q.faculty) {
    const faculty = FACULTIES.find((f) => f.value === profile.faculty);
    if (!faculty || !faculty.catalog.test(fold(q.faculty))) return false;
  }
  if (q.level) {
    const level = LEVELS.find((l) => l.value === profile.level);
    if (!level || !level.catalog.test(fold(q.level))) return false;
  }
  return true;
}

/**
 * The group the student's seat would come from, most specific first: one of
 * their programs (the one with the most free seats, since with doble programa
 * we can't tell which Banner uses), a faculty or level group that fits their
 * profile, or the group for everyone else. Null when the section reserves
 * nothing, or when none of its groups takes them.
 */
export function quotaForMe(quotas: ProgramQuota[], profile: Profile): ProgramQuota | null {
  if (quotas.length === 0) return null;
  const most = (list: ProgramQuota[]) => list.reduce((a, b) => (b.available > a.available ? b : a));
  const own = quotas.filter((q) => q.code !== OTHER_PROGRAMS && isMyProgram(q.code, profile));
  if (own.length > 0) return most(own);
  const broad = quotas.filter((q) => isBroadGroup(q) && q.max > 0 && fitsBroadGroup(q, profile));
  if (broad.length > 0) return most(broad);
  const rest = quotas.find(isEveryoneElse);
  return rest && rest.max > 0 ? rest : null;
}

/** True when the profile can't rule a faculty or level group in or out. */
export const profileMissesBroad = (quotas: ProgramQuota[], profile: Profile) =>
  quotas.some((q) => isBroadGroup(q) && q.max > 0 && ((q.faculty && !profile.faculty) || (q.level && !profile.level)));

/** Missing profile fields can change which group takes the student. */
export function quotaUncertain(quotas: ProgramQuota[], profile: Profile): boolean {
  const specific = quotas.filter((q) => q.code !== OTHER_PROGRAMS);
  if (specific.some((q) => isMyProgram(q.code, profile))) return false;
  return profileMissesBroad(quotas, profile)
    || (!profile.programs.length && specific.length > 0)
    || (!profile.level && specific.some((q) => profile.programs.some((p) => q.code === `M-${p.code}`)));
}

export const isProfileEmpty = (p: Profile) => !p.level && !p.faculty && p.programs.length === 0;

/** "ECONOMIA" -> "Economia": the catalog sends names in capitals, often without accents. */
export function programName(name: string): string {
  const lower = name.toLowerCase().replace(/\s+/g, " ").trim();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Restores a saved profile, ignoring anything malformed. */
export function toProfile(data: unknown): Profile {
  if (!data || typeof data !== "object") return EMPTY_PROFILE;
  const d = data as Partial<Record<keyof Profile, unknown>>;
  const programs = Array.isArray(d.programs)
    ? d.programs
        .filter((p): p is MyProgram => !!p && typeof p.code === "string" && typeof p.name === "string" && p.code !== OTHER_PROGRAMS)
        .slice(-MAX_MY_PROGRAMS)
    : [];
  return {
    level: LEVELS.some((l) => l.value === d.level) ? (d.level as Level) : "",
    faculty: FACULTIES.some((f) => f.value === d.faculty) ? (d.faculty as string) : "",
    programs,
  };
}

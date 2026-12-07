// Professor names: the catalog writes them surnames first, and we link each
// one to Los Estudiantes. Their profile URLs often use a shorter name than
// the catalog's, and we can't check which one exists (their robots.txt
// doesn't allow requests from our server), so we link a best guess and offer
// a web search limited to their professor pages as the fallback.

export const PROFESSORS_BASE = "https://losestudiantes.com/uniandes/professors/";

// Particles belong to the word after them: "DEL VALLE", "DE LA ROSA".
const PARTICLES = new Set(["da", "das", "de", "del", "der", "di", "do", "dos", "la", "las", "le", "los", "van", "von"]);

/** Splits a name into words, keeping particles with the word that follows. */
export function nameParts(name: string): string[] {
  const parts: string[] = [];
  let pending: string[] = [];
  for (const word of name.trim().split(/\s+/).filter(Boolean)) {
    pending.push(word);
    if (!PARTICLES.has(word.toLowerCase())) {
      parts.push(pending.join(" "));
      pending = [];
    }
  }
  if (pending.length) parts.push(pending.join(" "));
  return parts;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// First names that usually go with the second one ("Maria Isabel", "Juan Pablo").
const COMPOUND_FIRST = new Set(["ana", "jose", "juan", "luz", "maria"]);

/**
 * Best guess at a profile slug for a display name ("Nombre1 Nombre2
 * Apellido1 Apellido2"): the first given name and both surnames, the most
 * common form on Los Estudiantes ("andres-medaglia-gonzalez"), keeping both
 * given names when the first is one like Maria or Juan.
 */
export function professorSlug(name: string): string {
  const p = nameParts(name);
  const surnames = p.slice(-2);
  const given = COMPOUND_FIRST.has(slugify(p[0] ?? "")) ? p.slice(0, 2) : p.slice(0, 1);
  const guess = p.length >= 4 ? [...given, ...surnames] : p;
  return slugify(guess.join(" "));
}

/** Web search for the professor among Los Estudiantes' professor pages. */
export function professorSearchUrl(name: string): string {
  const q = `site:losestudiantes.com/uniandes/professors ${name.trim()}`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

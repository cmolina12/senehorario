// Links to a professor's Los Estudiantes profile. The catalog gives full
// names ("ANDRES LEONARDO MEDAGLIA GONZALEZ" after reordering), but Los
// Estudiantes often lists a shorter one ("andres-medaglia-gonzalez"), so we
// can't build the URL directly. /api/profesor tries these candidates and
// redirects to the first page that exists.

export const PROFESSORS_BASE = "https://losestudiantes.com/uniandes/professors/";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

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

/**
 * Slugs to try for a display name ("Nombre1 Nombre2 Apellido1 Apellido2"),
 * most specific first so the full name wins when it exists.
 */
export function professorSlugCandidates(name: string): string[] {
  const p = nameParts(name).map(slugify).filter(Boolean);
  const variants: string[][] = [p];
  if (p.length === 4 || p.length === 5) {
    // Given names first, then the two surnames.
    const [s1, s2] = p.slice(-2);
    const [g1, g2] = p;
    variants.push([g1, s1, s2]);
    if (p.length === 5) variants.push([g1, g2, s1, s2]);
    variants.push([g2, s1, s2], [g1, s1], [g2, s1]);
  } else if (p.length === 3) {
    const [g1, s1] = p;
    variants.push([g1, s1]);
  }
  return [...new Set(variants.map((v) => v.join("-")).filter(Boolean))];
}

/** Web search fallback when no candidate page exists. */
export function professorSearchUrl(name: string): string {
  const q = `site:losestudiantes.com/uniandes/professors ${name.trim()}`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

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

/**
 * Slugs to try for a display name ("Nombre1 Nombre2 Apellido1 Apellido2"),
 * most specific first so the full name wins when it exists.
 */
export function professorSlugCandidates(name: string): string[] {
  const p = slugify(name).split("-").filter(Boolean);
  const variants: string[][] = [p];
  if (p.length === 4) {
    const [g1, g2, s1, s2] = p;
    variants.push([g1, s1, s2], [g2, s1, s2], [g1, s1], [g2, s1]);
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

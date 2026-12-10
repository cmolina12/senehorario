// Prerequisites as the catalog writes them, "(MATE 1214 O MATE 1215) Y MATE 1105",
// turned into a tree we can show as "MATE1214 o MATE1215, y MATE1105".

export type Requirement =
  | { kind: "course"; code: string; name?: string }
  | { kind: "all" | "any"; items: Requirement[] };

export interface CatalogRequirement {
  code: string;
  descr: string;
}

export interface Restriction {
  /** "Nivel", "Programa"… */
  label: string;
  /** True for "solo", false for "excepto". */
  only: boolean;
  values: string[];
}

type Token = { kind: "course"; code: string } | { kind: "and" | "or" | "(" | ")" };

function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = [];
  // Courses ("MATE 1203") and requirement codes such as English levels or exams ("INGL4", "RLEC1").
  const pattern = /\s*(?:(\()|(\))|\b(Y)\b|\b(O)\b|([A-Z]{3,5})\s*(\d{4}[A-Z]?)|\b([A-Z]{3,5}\d{1,2})\b)/gy;
  let match: RegExpExecArray | null;
  let consumed = 0;
  while ((match = pattern.exec(expression)) !== null) {
    consumed = pattern.lastIndex;
    if (match[1]) tokens.push({ kind: "(" });
    else if (match[2]) tokens.push({ kind: ")" });
    else if (match[3]) tokens.push({ kind: "and" });
    else if (match[4]) tokens.push({ kind: "or" });
    else if (match[7]) tokens.push({ kind: "course", code: match[7] });
    else tokens.push({ kind: "course", code: `${match[5]}${match[6]}` });
  }
  // Anything we couldn't read means we'd show it wrong; give up instead.
  return expression.slice(consumed).trim() === "" ? tokens : null;
}

/** Y binds tighter than O, as in the catalog's own reading. */
function parse(tokens: Token[]): Requirement | null {
  let i = 0;
  const flatten = (kind: "all" | "any", items: Requirement[]): Requirement =>
    items.length === 1 ? items[0] : { kind, items: items.flatMap((x) => (x.kind === kind ? x.items : [x])) };

  const primary = (): Requirement | null => {
    const t = tokens[i++];
    if (!t) return null;
    if (t.kind === "course") return { kind: "course", code: t.code };
    if (t.kind === "(") {
      const inner = or();
      if (!inner || tokens[i++]?.kind !== ")") return null;
      return inner;
    }
    return null;
  };
  const and = (): Requirement | null => {
    const items = [primary()];
    while (tokens[i]?.kind === "and") {
      i++;
      items.push(primary());
    }
    return items.every(Boolean) ? flatten("all", items as Requirement[]) : null;
  };
  const or = (): Requirement | null => {
    const items = [and()];
    while (tokens[i]?.kind === "or") {
      i++;
      items.push(and());
    }
    return items.every(Boolean) ? flatten("any", items as Requirement[]) : null;
  };

  const tree = or();
  return tree && i === tokens.length ? tree : null;
}

/**
 * Course names in the same order as the codes. The description mirrors the
 * expression, but names can carry their own parentheses ("(HONORES)"), so only
 * unbalanced ones at the edges of each piece are structure. Null when the
 * pieces don't line up with the codes.
 */
function names(descr: string, count: number): string[] | null {
  const pieces = descr.split(/\s+(?:Y|O)\s+/);
  if (pieces.length !== count) return null;
  const balance = (s: string) => [...s].reduce((n, c) => n + (c === "(" ? 1 : c === ")" ? -1 : 0), 0);
  return pieces.map((piece) => {
    let name = piece.trim();
    while (name.startsWith("(") && balance(name) > 0) name = name.slice(1).trim();
    while (name.endsWith(")") && balance(name) < 0) name = name.slice(0, -1).trim();
    return name;
  });
}

function courses(r: Requirement): Extract<Requirement, { kind: "course" }>[] {
  return r.kind === "course" ? [r] : r.items.flatMap(courses);
}

/** One catalog entry as a tree with names, or null if it can't be read. */
export function parseRequirement({ code, descr }: CatalogRequirement): Requirement | null {
  const tokens = tokenize(code.trim());
  const tree = tokens && tokens.length > 0 ? parse(tokens) : null;
  if (!tree) return null;
  const leaves = courses(tree);
  const found = names(descr.trim(), leaves.length);
  // Requirement codes come back as their own name ("INGL4"); leave those without one.
  if (found) leaves.forEach((leaf, i) => found[i] !== leaf.code && (leaf.name = titleName(found[i])));
  return tree;
}

/** Several catalog entries all apply. Null when there are none or one can't be read. */
export function parseRequirements(list: CatalogRequirement[]): Requirement | null {
  const trees = list.filter((r) => r.code.trim()).map(parseRequirement);
  if (trees.length === 0 || trees.some((t) => !t)) return null;
  return trees.length === 1 ? trees[0] : { kind: "all", items: trees as Requirement[] };
}

/** "CÁLCULO DIFERENCIAL (HONORES)" -> "Cálculo diferencial (honores)"; "FÍSICA II" keeps its II. */
function titleName(name: string): string {
  const lower = name
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b(ii|iii|iv|vi|vii|viii|ix)\b/g, (n) => n.toUpperCase());
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** A short line for the folded view: "3 opciones", "Uno de 3 cursos", "5 requisitos". */
export function requirementSummary(r: Requirement): string {
  if (r.kind === "course") return r.name ? `${r.code} · ${r.name}` : r.code;
  const n = r.items.length;
  if (r.kind === "all") return `${n} requisitos`;
  return r.items.every((x) => x.kind === "course") ? `Uno de ${n} cursos` : `${n} opciones`;
}

// The catalog's restriction types, as students know them.
const RESTRICTION_LABELS: Record<string, string> = {
  NIVEL: "Nivel",
  C_ESTUDIO: "Programa",
  PROGRAMA: "Programa",
  FACULTAD: "Facultad",
  CAMPUS: "Sede",
  CLASIFICACION: "Semestre",
};

/** { type: "NIVEL", ind: "INCLUYE(SOLO)", desc: ["PREGRADO"] } -> Nivel: solo Pregrado. */
export function toRestriction(raw: { type?: string; ind?: string; desc?: string[] }): Restriction | null {
  if (!raw.type || !raw.desc?.length) return null;
  return {
    label: RESTRICTION_LABELS[raw.type.toUpperCase()] ?? titleName(raw.type.replace(/_/g, " ")),
    only: !/excluye/i.test(raw.ind ?? ""),
    values: raw.desc.map(titleName),
  };
}

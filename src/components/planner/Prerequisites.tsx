"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { cn } from "@/lib/format";
import { parseRequirements, requirementSummary, toRestriction, type Requirement, type Restriction } from "@/lib/prerequisites";
import type { Section } from "@/lib/types";

/**
 * What a section asks before you can register, from the catalog. Shown as
 * written: we don't know which courses the student has passed, and Banner
 * checks it anyway.
 */
export function Prerequisites({ section }: { section: Pick<Section, "term" | "ptrm" | "nrc"> }) {
  const [state, setState] = useState<{ key: string; details: api.CourseDetails | "error" } | null>(null);
  const key = `${section.term}-${section.ptrm}-${section.nrc}`;

  useEffect(() => {
    let cancelled = false;
    api
      .getCourseDetails(section.term, section.ptrm, section.nrc)
      .then((details) => !cancelled && setState({ key, details }))
      .catch(() => !cancelled && setState({ key, details: "error" }));
    return () => {
      cancelled = true;
    };
  }, [key, section.term, section.ptrm, section.nrc]);

  const details = state?.key === key ? state.details : undefined;

  if (details === undefined) {
    return (
      <Row label="Prerrequisitos">
        <span className="inline-block h-3.5 w-24 animate-pulse rounded bg-surface-inset" aria-label="Consultando prerrequisitos" />
      </Row>
    );
  }
  if (details === "error") {
    return (
      <Row label="Prerrequisitos">
        No pudimos consultarlos
      </Row>
    );
  }
  // Keyed by section so it folds again when another class opens.
  return <Body key={key} details={details} />;
}

/** Folded to one line by default: real requirements can run long. */
function Body({ details }: { details: api.CourseDetails }) {
  const [open, setOpen] = useState(false);
  const listed = details.prereq.filter((p) => p.code.trim());
  const tree = parseRequirements(listed);
  const restrictions = details.restr.map(toRestriction).filter((r) => r !== null);
  const foldable = listed.length > 0;

  return (
    <div className="space-y-2.5">
      {foldable ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="w-full text-left">
          <Row label="Prerrequisitos">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate">{tree ? requirementSummary(tree) : "Ver en la oferta"}</span>
              <i className={cn("bi bi-chevron-down text-xs text-fg-muted transition-transform", open && "rotate-180")} aria-hidden="true"></i>
            </span>
          </Row>
        </button>
      ) : (
        <Row label="Prerrequisitos">
          Ninguno en la oferta
        </Row>
      )}
      {listed.length === 0 || !open ? null : tree ? (
        <>
          <RequirementView requirement={tree} />
          {courseList(tree).some((c) => c.starred) && (
            <p className="text-xs text-fg-muted">
              * Así aparece en la oferta. En Banner suele indicar que puedes verla al mismo tiempo, confírmalo con tu programa.
            </p>
          )}
        </>
      ) : (
        // Something we couldn't read: show the catalog's own words rather than guess.
        <p className="text-xs leading-relaxed text-fg-secondary">{sentence(listed.map((p) => p.descr).join(" Y "))}</p>
      )}
      {restrictions.map((r) => (
        <Row key={r.label} label="Inscripción">
          {restrictionText(r)}
        </Row>
      ))}
    </div>
  );
}

/** Top level: says what's needed, then lists it. */
function RequirementView({ requirement: r }: { requirement: Requirement }) {
  if (r.kind === "course") return <Group items={[r]} />;
  if (r.kind === "all") return <Captioned caption="Necesitas todos estos">{<Groups items={r.items} />}</Captioned>;
  // Alternatives that are single courses read as one list; whole paths read as options.
  if (r.items.every((x) => x.kind === "course")) {
    return <Captioned caption="Necesitas uno de estos">{<Group items={r.items} />}</Captioned>;
  }
  return (
    <Captioned caption="Cumple una de estas opciones">
      <div className="space-y-1.5">
        {r.items.map((option, i) => (
          <div key={i} className="rounded-lg bg-surface-inset px-3 py-2">
            <p className="mb-1 text-2xs font-semibold tracking-wide text-fg-muted uppercase">Opción {i + 1}</p>
            <Groups items={option.kind === "all" ? option.items : [option]} />
          </div>
        ))}
      </div>
    </Captioned>
  );
}

function Captioned({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-fg-secondary">{caption}</p>
      {children}
    </div>
  );
}

/** Groups that are all needed, split by a hairline. */
function Groups({ items }: { items: Requirement[] }) {
  return (
    <div className="divide-y divide-border/70">
      {items.map((item, i) => (
        <div key={i} className="py-1 first:pt-0 last:pb-0">
          <Group items={item.kind === "any" ? item.items : [item]} />
        </div>
      ))}
    </div>
  );
}

// Long lists of alternatives (English levels, say) show a few and fold the rest.
const FOLD_AFTER = 4;
const FOLDED = 3;

/** Alternatives: every line after the first starts with a quiet "o". */
function Group({ items }: { items: Requirement[] }) {
  const [open, setOpen] = useState(false);
  const folded = !open && items.length > FOLD_AFTER;
  const shown = folded ? items.slice(0, FOLDED) : items;
  return (
    <ul>
      {shown.map((item, i) => (
        <li key={i} className="flex min-w-0 items-baseline gap-1.5 py-0.5">
          <span className="w-3 shrink-0 text-2xs text-fg-muted">{i > 0 ? "o" : ""}</span>
          {item.kind === "course" ? (
            <CourseLine course={item} />
          ) : (
            // A pair needed together inside alternatives ("FISI1028 y FISI1029").
            <span className="text-xs font-semibold text-fg-secondary tabular-nums">{courseCodes(item).join(" y ")}</span>
          )}
        </li>
      ))}
      {folded && (
        <li className="flex items-baseline gap-1.5 py-0.5">
          <span className="w-3 shrink-0 text-2xs text-fg-muted">o</span>
          <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-fg-secondary underline-offset-2 hover:text-fg hover:underline">
            {items.length - FOLDED} opciones más
          </button>
        </li>
      )}
    </ul>
  );
}

function CourseLine({ course }: { course: Extract<Requirement, { kind: "course" }> }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2.5">
      <span className="w-[4.25rem] shrink-0 text-xs font-semibold text-fg-secondary tabular-nums">
        {course.code}
        {course.starred && <span className="text-fg-muted">*</span>}
      </span>
      {/* Requirement codes like INGL4 have no name; say what kind of thing they are. */}
      <span className={cn("truncate text-sm", course.name ? "text-fg" : "text-fg-muted")}>{course.name ?? requirementKind(course.code)}</span>
    </span>
  );
}

const courseCodes = (r: Requirement): string[] => (r.kind === "course" ? [r.code] : r.items.flatMap(courseCodes));

/** "Solo para estudiantes de pregrado", "Solo para estudiantes de Economia, Gobierno…". */
function restrictionText(r: Restriction): string {
  const values = r.label === "Nivel" ? r.values.map((v) => v.toLowerCase()).join(" o ") : r.values.join(", ");
  const who = r.label === "Nivel" || r.label === "Programa" ? `estudiantes de ${values}` : `${r.label.toLowerCase()}: ${values}`;
  return r.only ? `Solo para ${who}` : `No disponible para ${who}`;
}

/** Catalog capitals as a calm sentence: "(CÁLCULO O FÍSICA) Y …" -> "(Cálculo o física) y …". */
function sentence(text: string): string {
  const lower = text.replace(/\s+/g, " ").trim().toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Codes without a course number are exams or language levels, not classes. */
const requirementKind = (code: string) => (/\d{4}/.test(code) ? "" : "Requisito o examen");

/** Label above, value below, like the grid at the top of the details. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-fg-muted">{label}</p>
      <div className="text-sm text-fg">{children}</div>
    </div>
  );
}

const courseList = (r: Requirement): Extract<Requirement, { kind: "course" }>[] =>
  r.kind === "course" ? [r] : r.items.flatMap(courseList);

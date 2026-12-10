"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { parseRequirements, toRestriction, type Requirement, type Restriction } from "@/lib/prerequisites";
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

  return (
    <div className="space-y-1.5">
      <h3 className="text-xs text-fg-muted">Prerrequisitos</h3>
      {details === undefined ? (
        <div className="h-4 w-48 animate-pulse rounded bg-surface-inset" aria-label="Consultando prerrequisitos" />
      ) : details === "error" ? (
        <p className="text-xs text-fg-muted">No pudimos consultar los prerrequisitos de esta sección.</p>
      ) : (
        <Body details={details} />
      )}
    </div>
  );
}

function Body({ details }: { details: api.CourseDetails }) {
  const listed = details.prereq.filter((p) => p.code.trim());
  const tree = parseRequirements(listed);
  const restrictions = details.restr.map(toRestriction).filter((r) => r !== null);

  return (
    <div className="space-y-2 text-sm">
      {listed.length === 0 ? (
        <p className="text-xs text-fg-secondary">La oferta no lista prerrequisitos para esta sección.</p>
      ) : tree ? (
        <RequirementView requirement={tree} />
      ) : (
        // Something we couldn't read: show the catalog's own words rather than guess.
        <p className="text-fg-secondary">{listed.map((p) => p.descr.replace(/\s+/g, " ").trim()).join(" Y ")}</p>
      )}
      {restrictions.map((r) => (
        <p key={r.label} className="flex items-start gap-1.5 text-xs text-fg-secondary">
          <i className="bi bi-person-check mt-px" aria-hidden="true"></i>
          <span>{restrictionText(r)}</span>
        </p>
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

/** Alternatives: every line after the first starts with a quiet "o". */
function Group({ items }: { items: Requirement[] }) {
  return (
    <ul>
      {items.map((item, i) => (
        <li key={i} className="flex min-w-0 items-baseline gap-1.5 py-0.5">
          <span className="w-3 shrink-0 text-2xs text-fg-muted">{i > 0 ? "o" : ""}</span>
          {item.kind === "course" ? (
            <CourseLine course={item} />
          ) : (
            // Rare: a nested Y inside alternatives; list its courses joined.
            <span className="text-sm">{courseCodes(item).join(" y ")}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function CourseLine({ course }: { course: Extract<Requirement, { kind: "course" }> }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2.5">
      <span className="w-[4.25rem] shrink-0 text-xs font-semibold text-fg-secondary tabular-nums">{course.code}</span>
      <span className="truncate text-sm text-fg">{course.name ?? ""}</span>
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

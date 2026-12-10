"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { parseRequirements, toRestriction, type Requirement } from "@/lib/prerequisites";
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
        <p key={r.label} className="text-xs text-fg-secondary">
          <span className="font-semibold text-fg">{r.label}:</span> {r.only ? "solo" : "excepto"} {r.values.join(", ")}
        </p>
      ))}
    </div>
  );
}

/** Top level: says what's needed, then lists it. */
function RequirementView({ requirement: r }: { requirement: Requirement }) {
  if (r.kind === "course") return <CourseLine course={r} />;
  if (r.kind === "all") {
    return (
      <div>
        <p className="mb-1 text-xs text-fg-muted">Necesitas todos estos:</p>
        <Stack items={r.items} />
      </div>
    );
  }
  // Alternatives that are single courses read as one list; whole paths read as options.
  if (r.items.every((x) => x.kind === "course")) {
    return (
      <div>
        <p className="mb-1 text-xs text-fg-muted">Necesitas uno de estos:</p>
        <Stack items={r.items} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-xs text-fg-muted">Cumple una de estas opciones:</p>
      {r.items.map((option, i) => (
        <div key={i} className="rounded-lg border border-border px-3 py-2">
          <p className="mb-1 text-2xs font-semibold text-fg-muted">Opción {i + 1}</p>
          <Stack items={option.kind === "all" ? option.items : [option]} />
        </div>
      ))}
    </div>
  );
}

/** Items stacked are all needed; a group of alternatives inside says "uno de". */
function Stack({ items }: { items: Requirement[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li key={i} className="min-w-0">
          {item.kind === "course" ? (
            <CourseLine course={item} />
          ) : (
            <div className="border-l-2 border-border pl-3">
              <p className="text-2xs text-fg-muted">{item.kind === "any" ? "Uno de:" : "Todos:"}</p>
              <Stack items={item.items} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function CourseLine({ course }: { course: Extract<Requirement, { kind: "course" }> }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      <span className="shrink-0 font-semibold tabular-nums">{course.code}</span>
      {course.name && <span className="truncate text-fg-secondary">{course.name}</span>}
    </span>
  );
}

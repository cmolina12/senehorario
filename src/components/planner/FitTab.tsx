"use client";

import { useMemo, useState } from "react";
import { CardSkeletons, EmptyState } from "@/components/ui";
import { DEPARTMENTS, FIT_ATTRS, fitSourceLabel, type FitSource } from "@/lib/fit-sources";
import { CBU_AREA_FILTERS, plural } from "@/lib/format";
import { filterCourses, hasActiveFilters, NO_FILTERS, type SearchFilters } from "@/lib/search-filters";
import { coursesInTerm } from "@/lib/terms";
import type { Course, ScheduledSection, Section } from "@/lib/types";
import { CourseCard } from "./CourseCard";
import { FilterChip, SectionFilterBar } from "./filters";
import { SectionRow } from "./SectionRow";
import type { FitCoursesState } from "./useFitCourses";

interface Props {
  source: FitSource;
  onSourceChange: (source: FitSource) => void;
  fit: FitCoursesState;
  term: string | null;
  optionNumber: number;
  /** The schedule option being viewed; null when nothing has been generated. */
  schedule: ScheduledSection[] | null;
  selectedCount: (courseCode: string) => number;
  /** Color of a selected course; undefined when it isn't selected. */
  colorFor: (courseCode: string) => string | undefined;
  isSectionSelected: (courseCode: string, section: Section) => boolean;
  onToggleSection: (course: Course, section: Section) => void;
}

// Tipo E and Epsilon narrow the CBU and department lists further.
const NARROWING_ATTRS = FIT_ATTRS.filter((a) => a.code !== "INGL");

export function FitTab({
  source,
  onSourceChange,
  fit,
  term,
  optionNumber,
  schedule,
  selectedCount,
  colorFor,
  isSectionSelected,
  onToggleSection,
}: Props) {
  const [filters, setFilters] = useState<SearchFilters>(NO_FILTERS);
  const [attrFilters, setAttrFilters] = useState<string[]>([]);
  const [areaFilter, setAreaFilter] = useState("");
  const [department, setDepartment] = useState(source.kind === "department" ? source.code : "");
  const [pickingDepartment, setPickingDepartment] = useState(source.kind === "department");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const isCbu = source.kind === "cbu";
  const narrows = source.kind !== "attr";

  const fitting = useMemo(() => {
    if (!schedule) return [];
    const pool = coursesInTerm(fit.courses, term)
      .filter((course) => !isCbu || !areaFilter || course.code.startsWith(`CBU${areaFilter}`))
      .map((course) => ({
        ...course,
        sections: course.sections.filter(
          (s) => !narrows || attrFilters.length === 0 || attrFilters.some((f) => s.attrs?.includes(f)),
        ),
      }));
    return filterCourses(pool, { ...filters, fitsSchedule: true }, schedule);
  }, [fit.courses, term, schedule, isCbu, narrows, areaFilter, attrFilters, filters]);

  if (!schedule) {
    return (
      <div className="p-4">
        <EmptyState icon="bi-stars" title="Cursos que encajan en tu horario">
          Cuando tengas un horario generado, aquí verás los CBUs, cursos Tipo E, Epsilon o de cualquier departamento
          que caben en sus espacios libres.
        </EmptyState>
      </div>
    );
  }

  const choose = (next: FitSource) => {
    setPickingDepartment(next.kind === "department");
    onSourceChange(next);
  };
  const submitDepartment = (code: string) => {
    const clean = code.trim().toUpperCase();
    setDepartment(clean);
    if (/^[A-Z]{3,5}$/.test(clean)) onSourceChange({ kind: "department", code: clean });
  };
  const toggleAttr = (code: string) =>
    setAttrFilters((f) => (f.includes(code) ? f.filter((x) => x !== code) : [...f, code]));
  const clearAll = () => {
    setFilters(NO_FILTERS);
    setAttrFilters([]);
    setAreaFilter("");
  };
  const hasFilters = hasActiveFilters(filters) || (narrows && attrFilters.length > 0) || (isCbu && !!areaFilter);
  const waitingForDepartment = pickingDepartment && source.kind !== "department";
  const label = fitSourceLabel(source);

  return (
    <div className="space-y-4 p-4">
      <div>
        <h2 className="text-base font-extrabold tracking-tight">Encajan en la opción {optionNumber}</h2>
        <p className="text-sm text-fg-secondary">
          {waitingForDepartment
            ? "Escribe el código de un departamento"
            : fit.loading
              ? `Cargando ${label}…`
              : `${fitting.length} ${plural(fitting.length, "curso encaja", "cursos encajan")} sin choques`}
        </p>
      </div>

      <div className="space-y-2">
        <FilterRow label="Buscar en">
          <FilterChip active={isCbu && !pickingDepartment} onClick={() => choose({ kind: "cbu" })}>
            CBUs
          </FilterChip>
          {FIT_ATTRS.map((a) => (
            <FilterChip
              key={a.code}
              active={source.kind === "attr" && source.code === a.code && !pickingDepartment}
              onClick={() => choose({ kind: "attr", code: a.code })}
            >
              {a.label}
            </FilterChip>
          ))}
          <FilterChip
            active={pickingDepartment}
            onClick={() => {
              setPickingDepartment(true);
              if (/^[A-Z]{3,5}$/.test(department)) onSourceChange({ kind: "department", code: department });
            }}
          >
            Departamento
          </FilterChip>
        </FilterRow>

        {pickingDepartment && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submitDepartment(department);
            }}
          >
            <input
              type="text"
              list="fit-departments"
              enterKeyHint="search"
              autoCapitalize="characters"
              maxLength={5}
              placeholder="Código, por ejemplo IIND"
              aria-label="Código del departamento"
              value={department}
              onChange={(e) => {
                const value = e.target.value.toUpperCase();
                setDepartment(value);
                // Picking a suggestion loads it right away.
                if (DEPARTMENTS.includes(value)) submitDepartment(value);
              }}
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-fg uppercase placeholder:text-fg-muted placeholder:normal-case transition focus:border-accent focus:ring-3 focus:ring-accent/25 focus:outline-none"
            />
            <datalist id="fit-departments">
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
            <button
              type="submit"
              className="h-9 shrink-0 rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
            >
              Ver
            </button>
          </form>
        )}

        {!waitingForDepartment && narrows && (
          <FilterRow label="Que sean">
            {NARROWING_ATTRS.map((a) => (
              <FilterChip key={a.code} active={attrFilters.includes(a.code)} onClick={() => toggleAttr(a.code)}>
                {a.label}
              </FilterChip>
            ))}
          </FilterRow>
        )}
        {!waitingForDepartment && isCbu && (
          <FilterRow label="Área">
            {CBU_AREA_FILTERS.map((f) => (
              <FilterChip
                key={f.value}
                active={areaFilter === f.value}
                onClick={() => setAreaFilter((a) => (a === f.value ? "" : f.value))}
              >
                {f.label}
              </FilterChip>
            ))}
          </FilterRow>
        )}
        {!waitingForDepartment && (
          <div className="border-t border-border pt-2">
            <SectionFilterBar
              filters={filters}
              onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
              english={!(source.kind === "attr" && source.code === "INGL")}
            />
          </div>
        )}
      </div>

      {!waitingForDepartment && fit.loading && <CardSkeletons count={4} label={`Cargando ${label}…`} />}
      {!waitingForDepartment && fit.error && (
        <EmptyState icon="bi-exclamation-triangle" tone="danger" title={`No pudimos cargar los ${label}`}>
          {fit.error}{" "}
          <button type="button" onClick={fit.retry} className="font-semibold text-fg underline underline-offset-2">
            Reintentar
          </button>
        </EmptyState>
      )}
      {!waitingForDepartment && !fit.loading && !fit.error && fitting.length === 0 && (
        <EmptyState icon="bi-calendar-x" title="Ningún curso encaja">
          {hasFilters ? (
            <button type="button" onClick={clearAll} className="font-semibold text-fg underline underline-offset-2">
              Quitar filtros
            </button>
          ) : (
            `No hay ${label} que quepan en esta opción.`
          )}
        </EmptyState>
      )}
      {!waitingForDepartment && !fit.loading && !fit.error && fitting.length > 0 && (
        <div className="space-y-2.5">
          {fit.truncated && (
            <p className="text-xs text-fg-muted">
              La oferta devolvió demasiados resultados y solo vemos una parte. Filtra por departamento para verlos todos.
            </p>
          )}
          {fitting.map((course) => (
            <CourseCard
              key={course.code}
              code={course.code}
              title={course.title}
              credits={course.credits}
              color={colorFor(course.code)}
              expanded={!!expanded[course.code]}
              onToggleExpanded={() => setExpanded((x) => ({ ...x, [course.code]: !x[course.code] }))}
              selectedCount={selectedCount(course.code)}
              meta={`${course.sections.length} ${plural(course.sections.length, "sección", "secciones")}`}
            >
              <div className="divide-y divide-border">
                {course.sections.map((section) => (
                  <SectionRow
                    key={`${section.term}-${section.nrc}`}
                    section={section}
                    showAttrs
                    selected={isSectionSelected(course.code, section)}
                    onToggle={() => onToggleSection(course, section)}
                  />
                ))}
              </div>
            </CourseCard>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2" role="group" aria-label={label}>
      <span className="w-16 shrink-0 pt-1.5 text-xs text-fg-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

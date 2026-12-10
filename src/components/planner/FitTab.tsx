"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CardSkeletons, EmptyState } from "@/components/ui";
import { DEPARTMENTS, FIT_ATTRS, fitSourceLabel, type FitSource } from "@/lib/fit-sources";
import { CBU_AREA_FILTERS, cn, plural } from "@/lib/format";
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
  const [pickingDepartment, setPickingDepartment] = useState(false);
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
    setPickingDepartment(false);
    onSourceChange(next);
  };
  const toggleAttr = (code: string) =>
    setAttrFilters((f) => (f.includes(code) ? f.filter((x) => x !== code) : [...f, code]));
  const clearAll = () => {
    setFilters(NO_FILTERS);
    setAttrFilters([]);
    setAreaFilter("");
  };
  const hasFilters = hasActiveFilters(filters) || (narrows && attrFilters.length > 0) || (isCbu && !!areaFilter);
  const label = fitSourceLabel(source);

  return (
    <div className="space-y-4 p-4">
      <div>
        <h2 className="text-base font-extrabold tracking-tight">Encajan en la opción {optionNumber}</h2>
        <p className="text-sm text-fg-secondary">
          {fit.loading
              ? `Cargando ${label}…`
              : `${fitting.length} ${plural(fitting.length, "curso encaja", "cursos encajan")} sin choques`}
        </p>
      </div>

      <div className="space-y-2">
        <FilterRow label="Buscar en">
          <FilterChip active={isCbu} onClick={() => choose({ kind: "cbu" })}>
            CBUs
          </FilterChip>
          {FIT_ATTRS.map((a) => (
            <FilterChip
              key={a.code}
              active={source.kind === "attr" && source.code === a.code}
              onClick={() => choose({ kind: "attr", code: a.code })}
            >
              {a.label}
            </FilterChip>
          ))}
          <FilterChip
            active={source.kind === "department"}
            onClick={() => setPickingDepartment((p) => !p)}
            expanded={pickingDepartment}
          >
            {source.kind === "department" ? source.code : "Departamento"}
            <i className={cn("bi bi-chevron-down text-2xs transition-transform", pickingDepartment && "rotate-180")} aria-hidden="true"></i>
          </FilterChip>
        </FilterRow>

        {pickingDepartment && (
          <DepartmentPicker
            current={source.kind === "department" ? source.code : ""}
            onPick={(code) => choose({ kind: "department", code })}
            onClose={() => setPickingDepartment(false)}
          />
        )}

        {narrows && (
          <FilterRow label="Que sean">
            {NARROWING_ATTRS.map((a) => (
              <FilterChip key={a.code} active={attrFilters.includes(a.code)} onClick={() => toggleAttr(a.code)}>
                {a.label}
              </FilterChip>
            ))}
          </FilterRow>
        )}
        {isCbu && (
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
        {(
          <div className="border-t border-border pt-2">
            <SectionFilterBar
              filters={filters}
              onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
              english={!(source.kind === "attr" && source.code === "INGL")}
            />
          </div>
        )}
      </div>

      {fit.loading && <CardSkeletons count={4} label={`Cargando ${label}…`} />}
      {fit.error && (
        <EmptyState icon="bi-exclamation-triangle" tone="danger" title={`No pudimos cargar los ${label}`}>
          {fit.error}{" "}
          <button type="button" onClick={fit.retry} className="font-semibold text-fg underline underline-offset-2">
            Reintentar
          </button>
        </EmptyState>
      )}
      {!fit.loading && !fit.error && fitting.length === 0 && (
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
      {!fit.loading && !fit.error && fitting.length > 0 && (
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

/**
 * Every department code as a grid, narrowed as you type. Enter picks the first
 * match, or the typed code itself when it isn't in the list yet.
 */
function DepartmentPicker({
  current,
  onPick,
  onClose,
}: {
  current: string;
  onPick: (code: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    input.current?.focus();
    // Show the current department without scrolling the page itself.
    const selected = list.current?.querySelector<HTMLElement>("[aria-selected=true]");
    if (list.current && selected) list.current.scrollTop = selected.offsetTop - 4;
  }, []);

  const typed = query.trim().toUpperCase();
  // Codes that start with what was typed come first: "IN" -> INTL before AFIN.
  const matches = [
    ...DEPARTMENTS.filter((d) => d.startsWith(typed)),
    ...DEPARTMENTS.filter((d) => !d.startsWith(typed) && d.includes(typed)),
  ];
  const pick = () => {
    if (matches.length > 0) onPick(matches[0]);
    else if (/^[A-Z]{3,5}$/.test(typed)) onPick(typed);
  };

  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface-inset p-2.5">
      <div className="relative">
        <i className="bi bi-search pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-fg-muted" aria-hidden="true"></i>
        <input
          ref={input}
          type="text"
          enterKeyHint="go"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={5}
          placeholder="Busca un código, por ejemplo IIND"
          aria-label="Buscar departamento"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              pick();
            } else if (e.key === "Escape") onClose();
          }}
          className="h-9 w-full rounded-lg border border-border bg-surface pr-3 pl-8 text-sm text-fg uppercase placeholder:text-fg-muted placeholder:normal-case transition focus:border-accent focus:ring-3 focus:ring-accent/25 focus:outline-none"
        />
      </div>
      {matches.length > 0 ? (
        <div
          ref={list}
          className="scrollbar-thin relative grid max-h-44 grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-5"
          role="listbox"
          aria-label="Departamentos"
        >
          {matches.map((code) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={code === current}
              onClick={() => onPick(code)}
              className={cn(
                "rounded-md px-2 py-1.5 text-xs font-semibold transition",
                code === current ? "bg-accent text-on-accent" : "text-fg-secondary hover:bg-surface-hover hover:text-fg",
              )}
            >
              {code}
            </button>
          ))}
        </div>
      ) : (
        <p className="px-1 text-xs text-fg-muted">
          {/^[A-Z]{3,5}$/.test(typed) ? `Presiona Enter para buscar ${typed}.` : "Ningún código coincide."}
        </p>
      )}
    </div>
  );
}

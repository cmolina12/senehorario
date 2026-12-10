"use client";

import { cn } from "@/lib/format";
import { OTHER_PROGRAMS, programName, quotaForMe, type MyProgram } from "@/lib/reservations";
import { sectionKey, type Section } from "@/lib/types";
import { useReservations } from "./useReservations";

/**
 * How a section splits its seats between programs. Banner takes each student's
 * seat from their program's group, or from "otros programas"; the counts come
 * from the catalog, so they move as people register. Nothing shows for
 * sections that reserve no seats.
 */
export function ProgramSeats({
  section,
  myPrograms,
  onToggleProgram,
}: {
  section: Pick<Section, "term" | "nrc">;
  myPrograms: MyProgram[];
  onToggleProgram: (program: MyProgram) => void;
}) {
  const quotas = useReservations([section])[sectionKey(section)];

  if (quotas === undefined) {
    return <div className="h-4 w-40 animate-pulse rounded bg-surface-inset" aria-label="Consultando cupos por programa" />;
  }
  if (quotas === "error") {
    return <p className="text-xs text-fg-muted">No pudimos consultar si esta sección reserva cupos por programa.</p>;
  }
  if (quotas.length === 0) return null;

  // Otros programas last: it's the group most students use.
  const groups = [...quotas].sort((a, b) => Number(a.code === OTHER_PROGRAMS) - Number(b.code === OTHER_PROGRAMS));
  const total = groups.reduce((n, q) => n + q.max, 0) || 1;
  const mine = quotaForMe(groups, myPrograms);
  const marked = groups.filter((q) => myPrograms.some((p) => p.code === q.code));

  return (
    <div className="space-y-2.5 pt-2">
      <h4 className="text-xs text-fg-muted">Cupos por programa</h4>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-inset" aria-hidden="true">
        {groups.map((q, i) => (
          <div
            key={q.code}
            className={cn("relative h-full", i > 0 && "border-l-2 border-surface", q === mine ? "bg-accent/45" : "bg-border")}
            style={{ width: `${(q.max / total) * 100}%` }}
          >
            {/* The taken seats fill the group from the left. */}
            <div
              className={cn("h-full", q === mine ? "bg-accent" : "bg-fg-muted/60")}
              style={{ width: `${q.max ? (q.enrolled / q.max) * 100 : 100}%` }}
            />
          </div>
        ))}
      </div>

      <ul className="space-y-1">
        <li className="grid grid-cols-[0.5rem_minmax(0,1fr)_3.75rem_6.25rem] gap-x-2.5 px-2 text-2xs text-fg-muted" aria-hidden="true">
          <span />
          <span>Programa</span>
          <span className="text-right">Libres</span>
          <span />
        </li>
        {groups.map((q) => {
          const isOther = q.code === OTHER_PROGRAMS;
          const isMarked = myPrograms.some((p) => p.code === q.code);
          return (
            // Fixed columns keep counts and buttons lined up from row to row.
            <li
              key={q.code}
              className={cn(
                "grid grid-cols-[0.5rem_minmax(0,1fr)_3.75rem_6.25rem] items-center gap-x-2.5 rounded-lg px-2 py-1 text-xs",
                q === mine && "bg-accent-soft ring-1 ring-accent/40",
              )}
            >
              <span className={cn("size-2 rounded-full", q === mine ? "bg-accent" : "bg-fg-muted/60")} aria-hidden="true" />
              <span className={cn("truncate", q === mine ? "font-semibold text-fg" : "text-fg-secondary")} title={programName(q.name)}>
                {programName(q.name)}
              </span>
              <span className="text-right text-fg-secondary tabular-nums" aria-label={`${q.available} de ${q.max} cupos libres`}>
                {q.available} de {q.max}
              </span>
              {isOther ? (
                <span aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  aria-pressed={isMarked}
                  onClick={() => onToggleProgram({ code: q.code, name: programName(q.name) })}
                  className={cn(
                    "w-full rounded-full py-0.5 text-center text-2xs font-semibold transition",
                    isMarked ? "bg-accent text-on-accent" : "text-fg-muted ring-1 ring-border hover:text-fg hover:ring-border-strong",
                  )}
                >
                  {isMarked ? "Mi programa" : "Es mi programa"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <p className={cn("text-xs", mine ? "text-fg-secondary" : "font-medium text-warning")}>
        {!mine
          ? "Esta sección solo recibe a los programas de la lista."
          : marked.length > 1
            ? "Con doble programa, Banner decide de qué grupo sale tu cupo."
            : marked.length === 1
              ? `Tu cupo sale del grupo de ${programName(mine.name)}.`
              : myPrograms.length > 0
                ? "Tu programa no tiene cupos reservados aquí, así que usas los de otros programas."
                : "Si tu programa no está en la lista, usas los cupos de otros programas. Marca el tuyo para verlo resaltado en todas las clases."}
      </p>
    </div>
  );
}

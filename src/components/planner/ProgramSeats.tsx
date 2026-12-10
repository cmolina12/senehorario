"use client";

import { cn } from "@/lib/format";
import {
  isBroadGroup,
  isEveryoneElse,
  isMyProgram,
  isProfileEmpty,
  OTHER_PROGRAMS,
  profileMissesBroad,
  programName,
  quotaForMe,
  quotaKey,
  quotaLabel,
  type MyProgram,
  type Profile,
  type ProgramQuota,
} from "@/lib/reservations";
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
  profile,
  onToggleProgram,
}: {
  section: Pick<Section, "term" | "nrc">;
  profile: Profile;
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

  const mine = quotaForMe(quotas, profile);
  // Single programs, then faculty or level groups, then everyone else, which
  // most students use. Groups with no seats at all are left out.
  const order = (q: ProgramQuota) => (isEveryoneElse(q) ? 2 : isBroadGroup(q) ? 1 : 0);
  const groups = quotas.filter((q) => q.max > 0).sort((a, b) => order(a) - order(b));
  const total = groups.reduce((n, q) => n + q.max, 0) || 1;
  const ownGroups = groups.filter((q) => q.code !== OTHER_PROGRAMS && isMyProgram(q.code, profile));
  // Offer "Es mi programa" until a saved program shows up here; after that the
  // highlight says it, and changes happen in Preferencias.
  const offerMarking = ownGroups.length === 0 && groups.some((q) => q.code !== OTHER_PROGRAMS);
  const columns = offerMarking ? "grid-cols-[0.5rem_minmax(0,1fr)_3.75rem_6.25rem]" : "grid-cols-[0.5rem_minmax(0,1fr)_3.75rem]";

  return (
    <div className="space-y-2.5 pt-2">
      <h4 className="text-xs text-fg-muted">Cupos por programa</h4>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-inset" aria-hidden="true">
        {groups.map((q, i) => (
          <div
            key={quotaKey(q)}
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
        <li className={cn("grid gap-x-2.5 pr-1 pl-2 text-2xs text-fg-muted", columns)} aria-hidden="true">
          <span />
          <span>Programa</span>
          <span className="text-right">Libres</span>
          {offerMarking && <span />}
        </li>
        {groups.map((q) => {
          const isOther = q.code === OTHER_PROGRAMS;
          const isMarked = profile.programs.some((p) => p.code === q.code);
          return (
            // Fixed columns keep counts and buttons lined up from row to row.
            <li
              key={quotaKey(q)}
              className={cn(
                // pr-1 lets the buttons line up with the edge of the highlighted row.
                "grid items-center gap-x-2.5 rounded-lg py-1 pr-1 pl-2 text-xs",
                columns,
                q === mine && "bg-accent-soft ring-1 ring-accent/40",
              )}
            >
              <span className={cn("size-2 rounded-full", q === mine ? "bg-accent" : "bg-fg-muted/60")} aria-hidden="true" />
              <span className={cn("line-clamp-2 leading-snug", q === mine ? "font-semibold text-fg" : "text-fg-secondary")} title={quotaLabel(q)}>
                {quotaLabel(q)}
              </span>
              <span className="text-right text-fg-secondary tabular-nums" aria-label={`${q.available} de ${q.max} cupos libres`}>
                {q.available} de {q.max}
              </span>
              {!offerMarking ? null : isOther ? (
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

      <p className={cn("text-xs", mine ? "text-fg-secondary" : "font-medium text-warning")}>{explain(mine, ownGroups.length, groups, profile)}</p>
      {ownGroups.length > 0 && <p className="text-xs text-fg-muted">Puedes cambiar tus programas en Preferencias.</p>}
      {profileMissesBroad(groups, profile) && (
        <p className="text-xs text-fg-muted">
          Hay cupos para toda una facultad o nivel. Elige los tuyos en Preferencias para saber si te tocan.
        </p>
      )}
    </div>
  );
}

function explain(mine: ProgramQuota | null, ownGroups: number, groups: ProgramQuota[], profile: Profile): string {
  if (!mine) {
    return isProfileEmpty(profile)
      ? "Esta sección solo recibe a los grupos de la lista."
      : "Según tu perfil, esta sección no tiene cupos para ti.";
  }
  if (ownGroups > 1) return "Con doble programa, Banner decide de qué grupo sale tu cupo.";
  if (!isEveryoneElse(mine)) return `Tu cupo sale del grupo de ${quotaLabel(mine)}.`;
  if (isProfileEmpty(profile)) {
    return "Si tu programa no está en la lista, usas los cupos de otros programas. Marca el tuyo, o completa tu perfil en Preferencias, para verlo resaltado.";
  }
  return groups.length > 1
    ? "Ningún grupo de la lista es el tuyo, así que usas los cupos de otros programas."
    : "Usas los cupos de otros programas.";
}

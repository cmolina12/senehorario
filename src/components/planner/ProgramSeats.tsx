"use client";

import { cn } from "@/lib/format";
import {
  isBroadGroup,
  isEveryoneElse,
  isMyProgram,
  isProfileEmpty,
  OTHER_PROGRAMS,
  profileMissesBroad,
  quotaForMe,
  quotaKey,
  quotaLabel,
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
}: {
  section: Pick<Section, "term" | "nrc">;
  profile: Profile;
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
  const columns = "grid-cols-[0.5rem_minmax(0,1fr)_4.25rem]";

  return (
    <div className="space-y-2 pt-1">
      <h4 className="text-xs text-fg-muted">Por programa</h4>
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
        <li className={cn("grid gap-x-2.5 pr-1 pl-2 text-xs text-fg-muted", columns)} aria-hidden="true">
          <span />
          <span>Programa</span>
          <span className="text-right">Libres</span>
        </li>
        {groups.map((q) => {
          return (
            // Fixed columns keep counts and buttons lined up from row to row.
            <li
              key={quotaKey(q)}
              className={cn(
                // pr-1 lets the buttons line up with the edge of the highlighted row.
                // A table inside the section: one step below the main figures.
                "grid items-center gap-x-2.5 rounded-lg py-1 pr-1 pl-2 text-[0.8125rem]",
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
            </li>
          );
        })}
      </ul>

      {/* One short note: what it means for you, then where to change it. */}
      <p className="text-xs leading-relaxed text-fg-muted">
        <span className={mine ? "text-fg-secondary" : "font-medium text-warning"}>{explain(mine, ownGroups.length, groups, profile)}</span>{" "}
        {profileMissesBroad(groups, profile)
          ? "Hay cupos para toda una facultad o nivel. Elige los tuyos en Preferencias para saber si te tocan."
          : !isProfileEmpty(profile) && "Puedes cambiarlo en Preferencias."}
      </p>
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
    return "Si tu programa no está en la lista, usas los cupos de otros programas. Elige tu nivel, facultad y programa en Preferencias para ver cuál es tu grupo.";
  }
  return groups.length > 1
    ? "Ningún grupo de la lista es el tuyo, así que usas los cupos de otros programas."
    : "Usas los cupos de otros programas.";
}

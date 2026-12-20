"use client";

import { useEffect } from "react";
import { cn } from "@/lib/format";
import { useModalFocus } from "@/lib/use-modal-focus";
import { usePresence } from "@/lib/use-presence";
import { IconButton } from "@/components/ui";
import {
  cicloLabel,
  dayName,
  deliveryNote,
  formatLocation,
  plural,
  shortDate,
  shortTime,
  termLabel,
  titleCase,
} from "@/lib/format";
import type { Pins } from "@/lib/pins";
import { formatTerm } from "@/lib/terms";
import type { Profile } from "@/lib/reservations";
import { Prerequisites } from "./Prerequisites";
import { ProgramSeats } from "./ProgramSeats";
import { ClosedChip, ProfessorLinks, SeatMeter } from "./SectionRow";
import type { SelectedEventInfo } from "./usePlanner";

/** Class details: a side drawer on desktop, a bottom sheet on phones. */
export function DetailsDrawer({
  event: openEvent,
  onClose,
  pins,
  onTogglePin,
  profile,
}: {
  event: SelectedEventInfo | null;
  onClose: () => void;
  pins: Pins;
  onTogglePin: (courseCode: string, nrc: string) => void;
  profile: Profile;
}) {
  // Keep the last event on screen while the drawer slides out.
  const { rendered: event, closing } = usePresence(openEvent);
  const dialogRef = useModalFocus(!!openEvent);
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event) return null;
  const { section } = event;
  const term = termLabel(section);
  const courseCode = event.courseCode ?? section.courseCode;
  const pinned = pins[courseCode] === section.nrc;

  return (
    <div
      ref={dialogRef}
      inert={closing}
      className={cn("fixed inset-0 z-50", closing && "pointer-events-none")}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalles de ${event.courseCode}`}
    >
      <div
        className={cn("absolute inset-0 bg-black/30 backdrop-blur-[1px]", closing ? "animate-fade-out" : "animate-fade-in")}
        onClick={onClose}
      />
      <aside
        className={cn(
          "absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-border bg-surface shadow-2xl sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[380px] sm:rounded-none sm:rounded-l-2xl",
          closing ? "animate-sheet-out sm:animate-drawer-out" : "animate-sheet-in sm:animate-drawer-in",
        )}
      >
        <div className="sticky top-0 flex items-start gap-3 border-b border-border bg-surface px-5 py-4">
          <span
            className="mt-1.5 size-3 shrink-0 rounded-full"
            style={{ backgroundColor: event.color }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold tracking-tight">{event.courseCode}</p>
            <p className="text-sm text-fg-secondary">
              {event.courseTitle ? titleCase(event.courseTitle) : "No disponible"}
            </p>
          </div>
          <IconButton icon="bi-x-lg" label="Cerrar" className="-mt-1 -mr-2" onClick={onClose} />
        </div>

        <div className="space-y-5 px-5 py-4">
          <div className="space-y-1.5">
            <button
              type="button"
              aria-pressed={pinned}
              onClick={() => onTogglePin(courseCode, section.nrc)}
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                pinned
                  ? "bg-accent-soft text-fg ring-1 ring-accent hover:bg-accent-soft/70"
                  : "bg-accent text-on-accent hover:bg-accent-hover",
              )}
            >
              <i className={cn("bi", pinned ? "bi-pin-angle-fill" : "bi-pin-angle")} aria-hidden="true"></i>
              {pinned ? "Fijada · soltar" : "Fijar esta sección"}
            </button>
            <p className="text-center text-xs text-fg-muted">
              {pinned
                ? "Todas las opciones incluyen esta sección."
                : "Todas las opciones la incluirán, y el resto de tus cursos sigue variando."}
            </p>
          </div>

          <div className="divide-y divide-border">
            <Section>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <Info label="Sección" value={section.sectionId} />
                <Info label="NRC" value={section.nrc} />
                <Info label="Periodo" value={term === "Intersemestral" ? term : formatTerm(section.term)} />
                <Info label="Duración" value={cicloLabel(section)} />
                <Info
                  label="Créditos"
                  value={event.courseCredits != null ? `${event.courseCredits} ${plural(event.courseCredits, "crédito", "créditos")}` : "—"}
                />
                <Info label="Campus" value={section.campus ? titleCase(section.campus) : "—"} />
              </dl>
            </Section>

            <Section title="Cupos">
              <div className="flex items-center gap-2">
                <SeatMeter section={section} large />
                <ClosedChip section={section} />
              </div>
              <ProgramSeats section={section} profile={profile} />
            </Section>

            <Section title="Requisitos">
              <Prerequisites section={section} />
            </Section>

            {section.notes && (
              <Section title="Nota de la oferta">
                {/* Content, not a hint: same style as every other value here. */}
                <p className="text-sm text-fg">{section.notes}</p>
              </Section>
            )}

            {section.professors?.length > 0 && (
              <Section title={plural(section.professors.length, "Profesor", "Profesores")}>
                <ProfessorLinks professors={section.professors} stacked />
              </Section>
            )}

            <Section title="Horario">
              <ul className="divide-y divide-border rounded-xl border border-border">
                {section.meetings.map((m, i) => (
                  <li key={i} className="flex items-baseline gap-3 px-3 py-2.5 text-sm">
                    <span className="w-20 shrink-0">{dayName(m.day)}</span>
                    <span className="shrink-0">
                      {shortTime(m.start)}–{shortTime(m.end)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-right text-xs text-fg-muted" title={formatLocation(m.location)}>
                      {formatLocation(m.location)}
                    </span>
                  </li>
                ))}
                {section.meetings.length === 0 && (
                  <li className="px-3 py-2.5 text-sm text-fg">
                    Esta sección no tiene horario fijo en la oferta de cursos.
                  </li>
                )}
              </ul>
              {deliveryNote(section) && (
                <p className="flex gap-1.5 text-xs text-fg-muted">
                  <i className="bi bi-info-circle mt-px" aria-hidden="true"></i>
                  {deliveryNote(section)}
                </p>
              )}
            </Section>

            {section.sessions && section.sessions.length > 0 && (
              <Section title="Sesiones con fecha">
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {section.sessions.map((m, i) => (
                    <li key={i} className="flex items-baseline gap-3 px-3 py-2.5 text-sm">
                      <span className="w-20 shrink-0">
                        {dayName(m.day).slice(0, 3)} {shortDate(m.startDate!)}
                      </span>
                      <span className="shrink-0">
                        {shortTime(m.start)}–{shortTime(m.end)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-right text-xs text-fg-muted" title={formatLocation(m.location)}>
                        {formatLocation(m.location)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-fg-muted">Solo esos días, no cada semana. Se tienen en cuenta al buscar choques.</p>
              </Section>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-sm text-fg">{value}</dd>
    </div>
  );
}

/** One block of the details: a small heading, then its content. Dividers come from the parent. */
function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5 py-4 first:pt-0 last:pb-0">
      {title && <h3 className="text-2xs font-semibold tracking-wider text-fg-muted uppercase">{title}</h3>}
      {children}
    </section>
  );
}

import { Fragment } from "react";
import { Chip } from "@/components/ui";
import {
  attrLabel,
  cicloLabel,
  cn,
  dayLabel,
  deliveryLabel,
  deliveryNote,
  isClosedSection,
  professorUrl,
  seatLevel,
  sessionLabel,
  sessionsSummary,
  shortTime,
  termLabel,
  titleCase,
} from "@/lib/format";
import { professorSearchUrl } from "@/lib/professors";
import type { Section } from "@/lib/types";

const SEAT_COLORS = {
  available: "bg-success",
  low: "bg-warning",
  full: "bg-danger",
} as const;

/** The bar alone: full when seats are free, emptying as they fill, colored like the seat level. */
export function SeatBar({ available, total, className }: { available: number; total: number; className?: string }) {
  const level = seatLevel({ availableSeats: available, totalSeats: total });
  const ratio = total > 0 ? available / total : 0;
  return (
    <span className={cn("block h-1.5 overflow-hidden rounded-full bg-surface-inset", className ?? "w-14")}>
      <span
        className={cn("block h-full rounded-full", SEAT_COLORS[level])}
        style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 6 : 0)}%` }}
      />
    </span>
  );
}

export function SeatMeter({ section, large = false }: { section: Section; large?: boolean }) {
  // In the details every value reads at one weight; the lists keep the bold count.
  return (
    <span className={cn("inline-flex items-center gap-2 text-fg-secondary", large ? "text-sm" : "text-xs")}>
      <SeatBar available={section.availableSeats} total={section.totalSeats} />
      <span>
        <span className={cn("text-fg", !large && "font-semibold")}>{section.availableSeats}</span>/{section.totalSeats} cupos
      </span>
    </span>
  );
}

/** "Cerrada" chip for sections registered through sisinfo instead of Banner. */
export function ClosedChip({ section }: { section: Section }) {
  if (!isClosedSection(section)) return null;
  return <Chip className="bg-danger/15 text-danger">Cerrada</Chip>;
}

/** The catalog's note for a section (closed sections, co-requisites, reserved seats…). */
export function SectionNotes({ section }: { section: Section }) {
  if (!section.notes) return null;
  return (
    <p className="flex gap-1.5 text-xs leading-relaxed text-fg-secondary">
      <i className="bi bi-info-circle mt-px shrink-0 text-fg-muted" aria-hidden="true"></i>
      <span>
        <span className="sr-only">Nota de la oferta: </span>
        {section.notes}
      </span>
    </p>
  );
}

/**
 * Professor names linking to their Los Estudiantes profile (a best guess at
 * the URL), each with a search icon in case the guess misses.
 */
export function ProfessorLinks({
  professors,
  size = "sm",
  stacked = false,
}: {
  professors: string[];
  size?: "sm" | "xs";
  /** One name per line, in full, instead of a single truncated line. */
  stacked?: boolean;
}) {
  if (!professors?.length) return null;
  return (
    <p className={cn(stacked ? "flex flex-col gap-1 text-fg" : "truncate text-fg-secondary", size === "xs" ? "text-xs" : "text-sm")}>
      {professors.map((prof, i) => (
        <Fragment key={i}>
          <span>
          <a
            href={professorUrl(prof)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-border-strong underline-offset-2 transition hover:text-fg hover:decoration-fg-muted"
            title="Ver en Los Estudiantes"
          >
            {titleCase(prof)}
          </a>
          <a
            href={professorSearchUrl(prof)}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 text-fg-muted transition hover:text-fg"
            title="¿No es su perfil? Buscar en Los Estudiantes"
            aria-label={`Buscar a ${titleCase(prof)} en Los Estudiantes`}
          >
            <i className="bi bi-search text-[0.8em]" aria-hidden="true"></i>
          </a>
          </span>
          {!stacked && i < professors.length - 1 && ", "}
        </Fragment>
      ))}
    </p>
  );
}

export function MeetingChips({ section }: { section: Section }) {
  const sessions = section.sessions ?? [];
  if (section.meetings.length === 0 && sessions.length === 0) return <Chip>Sin horario</Chip>;
  const delivery = deliveryLabel(section);
  const note = deliveryNote(section);
  return (
    <>
      {section.meetings.map((m, i) => (
        <Chip key={i}>
          {dayLabel(m.day)} {shortTime(m.start)}–{shortTime(m.end)}
        </Chip>
      ))}
      {delivery && (
        <span title={note ?? undefined}>
          <Chip>
            <i className="bi bi-camera-video mr-1" aria-hidden="true"></i>
            {delivery}
            {note && <i className="bi bi-question-circle ml-1 text-fg-muted" aria-label={note}></i>}
          </Chip>
        </span>
      )}
      {sessions.length <= 2 ? (
        sessions.map((m, i) => (
          <Chip key={`s${i}`}>
            <i className="bi bi-calendar-event mr-1" aria-hidden="true"></i>
            {sessionLabel(m)}
          </Chip>
        ))
      ) : (
        <span title={sessions.map(sessionLabel).join("\n")}>
          <Chip>
            <i className="bi bi-calendar-event mr-1" aria-hidden="true"></i>
            {sessionsSummary(sessions)}
          </Chip>
        </span>
      )}
    </>
  );
}

interface Props {
  section: Section;
  selected: boolean;
  onToggle: () => void;
  showAttrs?: boolean;
}

export function SectionRow({ section, selected, onToggle, showAttrs }: Props) {
  const isHalf = section.ptrm === "8A" || section.ptrm === "8B";
  const term = termLabel(section);
  const delivery = deliveryLabel(section);
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="font-semibold">Sección {section.sectionId}</span>
          <span className="text-fg-muted">NRC {section.nrc}</span>
          {isHalf && (
            <Chip className="bg-accent-soft text-fg" >
              {cicloLabel(section)}
            </Chip>
          )}
          {term === "Intersemestral" && <Chip>Intersemestral</Chip>}
          <ClosedChip section={section} />
        </div>
        <ProfessorLinks professors={section.professors} />
        <div className="flex flex-wrap gap-1">
          <MeetingChips section={section} />
        </div>
        {showAttrs && section.attrs?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {section.attrs.filter((attr) => !(delivery && attr === "VIRT")).map((attr) => (
              <Chip key={attr} className="bg-primary/10 text-fg dark:bg-primary-light/40">
                {attrLabel(attr)}
              </Chip>
            ))}
          </div>
        )}
        <SeatMeter section={section} />
        <SectionNotes section={section} />
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={selected}
        aria-label={selected ? `Quitar sección ${section.sectionId}` : `Agregar sección ${section.sectionId}`}
        title={selected ? "Quitar del horario" : "Agregar al horario"}
        className={cn(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-90",
          selected
            ? "border-accent bg-accent text-on-accent hover:bg-accent-hover"
            : "border-border-strong text-fg-secondary hover:border-fg-muted hover:text-fg",
        )}
      >
        <i className={cn("bi", selected ? "bi-check-lg" : "bi-plus-lg")} aria-hidden="true"></i>
      </button>
    </div>
  );
}

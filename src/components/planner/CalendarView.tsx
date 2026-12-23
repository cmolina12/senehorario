"use client";

import type { EventInput } from "@fullcalendar/core";
import dynamic from "next/dynamic";
import { EmptyState, IconButton, Spinner } from "@/components/ui";
import { courseColor, type VisibleRange } from "@/lib/calendar-events";
import { clockTime, cn, plural, sessionLabel, sessionsSummary, titleCase } from "@/lib/format";
import { usePresence } from "@/lib/use-presence";
import type { OptionSummary, WeekPick } from "@/lib/highlights";
import type { Preferences } from "@/lib/preferences";

import { formatTerm } from "@/lib/terms";
import type { ScheduledSection } from "@/lib/types";
import { AgendaView } from "./AgendaView";
import { NrcList } from "./NrcList";
import { OptionStats, OptionWarnings } from "./OptionInsights";
import { PreferencesPanel } from "./PreferencesPanel";
import { SharePanel } from "./SharePanel";
import { WeekPicks } from "./WeekPicks";
import type { PlanNotice, SelectedEventInfo } from "./usePlanner";
import type { ProfileState } from "./useProfile";

// FullCalendar measures the DOM, so render it only in the browser.
const ScheduleCalendar = dynamic(() => import("./ScheduleCalendar"), { ssr: false });

interface Props {
  courseCount: number;
  /** Selected course codes in order; decides each course's color. */
  courseOrder: string[];
  totalCredits: number;
  term: string | null;
  optionCount: number;
  optionIndex: number;
  truncated: boolean;
  /** The options are the best found within the time limit, not necessarily the best there are. */
  approximate: boolean;
  /** Options for the current courses are still being generated. */
  searching: boolean;
  onOptionChange: (index: number) => void;
  schedule: ScheduledSection[] | null;
  events: EventInput[];
  range: VisibleRange;
  error: string;
  onEventClick: (info: SelectedEventInfo) => void;
  onGoToSearch: () => void;
  refreshing: boolean;
  /** When the plan was last checked against the live catalog. */
  verifiedAt: Date | null;
  notice: PlanNotice | null;
  onDismissNotice: () => void;
  /** Query string that reproduces the current plan, or null when there's nothing to share. */
  shareQuery: string | null;
  preferences: Preferences;
  onPreferencesChange: (next: Preferences) => void;
  schedules: ScheduledSection[][];
  /** The best options, shown as pictures. */
  picks: WeekPick[];
  /** What the option on screen is like. */
  summary: OptionSummary | null;
  profile: ProfileState;
}

export function CalendarView({
  courseCount,
  courseOrder,
  totalCredits,
  term,
  optionCount,
  optionIndex,
  truncated,
  approximate,
  searching,
  onOptionChange,
  schedule,
  events,
  range,
  error,
  onEventClick,
  onGoToSearch,
  refreshing,
  verifiedAt,
  notice,
  onDismissNotice,
  shareQuery,
  preferences,
  onPreferencesChange,
  schedules,
  picks,
  summary,
  profile,
}: Props) {
  const { rendered: shownNotice, closing: noticeClosing } = usePresence(notice);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 lg:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Tu horario</h1>
          <p className="text-sm text-fg-secondary">
            {courseCount === 0
              ? "Aún no has agregado cursos"
              : `${courseCount} ${plural(courseCount, "curso", "cursos")} · ${totalCredits} ${plural(totalCredits, "crédito", "créditos")}${term ? ` · ${formatTerm(term)}` : ""}`}
          </p>
          {refreshing ? (
            <p className="mt-1 inline-flex items-center gap-2 text-xs text-fg-muted">
              <Spinner className="size-3" /> Verificando cupos con la oferta actual…
            </p>
          ) : (
            // While options are generated, the search line takes this spot. Both
            // fade only after a moment, so quick searches don't flash anything.
            <div className="grid">
              {verifiedAt && courseCount > 0 && (
                <p
                  className={cn(
                    "mt-1 inline-flex items-center gap-1.5 text-xs text-fg-muted [grid-area:1/1]",
                    searching && "animate-fade-out [animation-delay:300ms]",
                  )}
                >
                  <i className="bi bi-check2-circle text-success" aria-hidden="true"></i>
                  Cupos y horarios verificados con la oferta oficial a las {clockTime(verifiedAt)}
                </p>
              )}
              {searching && (
                <p className="mt-1 inline-flex animate-fade-in items-center gap-2 text-xs text-fg-muted [animation-delay:300ms] [grid-area:1/1]">
                  <Spinner className="size-3" /> Buscando las mejores combinaciones…
                </p>
              )}
            </div>
          )}
        </div>

        {courseCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <PreferencesPanel
              value={preferences}
              onChange={onPreferencesChange}
              profile={profile}
              term={term}
            />
            {!searching && schedule && <NrcList schedule={schedule} optionNumber={optionIndex + 1} courseOrder={courseOrder} />}
            {!searching && schedule && shareQuery && term && (
              <SharePanel
                shareQuery={shareQuery}
                schedule={schedule}
                term={term}
                optionNumber={optionIndex + 1}
                courseOrder={courseOrder}
                credits={totalCredits}
              />
            )}
            {optionCount > 0 && (
              <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
                <IconButton
                  icon="bi-chevron-left"
                  label="Opción anterior"
                  className="size-8"
                  disabled={searching || optionIndex === 0}
                  onClick={() => onOptionChange(optionIndex - 1)}
                />
                <span
                  className="min-w-28 px-1 text-center text-sm"
                  title={
                    approximate
                      ? `Las ${optionCount} mejores combinaciones que encontramos, según tu orden. Hay tantas que no alcanzamos a revisarlas todas.`
                      : truncated
                        ? `Las ${optionCount} mejores combinaciones según tu orden`
                        : undefined
                  }
                >
                  Opción{" "}
                  <span key={optionIndex} className="inline-block animate-bump font-extrabold">
                    {optionIndex + 1}
                  </span>{" "}
                  de {optionCount}
                  {truncated && "+"}
                </span>
                <IconButton
                  icon="bi-chevron-right"
                  label="Opción siguiente"
                  className="size-8"
                  disabled={searching || optionIndex >= optionCount - 1}
                  onClick={() => onOptionChange(optionIndex + 1)}
                />
              </div>
            )}
          </div>
        )}
      </header>

      {shownNotice && (
        <div
          role="status"
          className={cn(
            "flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm",
            noticeClosing ? "animate-fade-out" : "animate-notice-in",
          )}
        >
          <i className="bi bi-arrow-repeat mt-0.5 text-warning" aria-hidden="true"></i>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{shownNotice.title}</p>
            {shownNotice.lines.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-fg-secondary">
                {shownNotice.lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>
          <IconButton icon="bi-x-lg" label="Cerrar aviso" className="-mt-1.5 -mr-2 size-8 text-xs" onClick={onDismissNotice} />
        </div>
      )}

      {schedule && !error && picks.length > 0 && (
        <div inert={searching} className={cn(searching && "opacity-60 transition-opacity delay-300")}>
          <WeekPicks
            picks={picks}
            schedules={schedules}
            optionIndex={optionIndex}
            onOptionChange={onOptionChange}
            courseOrder={courseOrder}
            range={range}
          />
        </div>
      )}

      {schedule && !error && summary && (
        <div className={cn("empty:hidden", searching && "opacity-60 transition-opacity delay-300")}>
          <OptionWarnings summary={summary} />
        </div>
      )}

      <div
        inert={searching}
        aria-busy={searching}
        className={cn(
          "overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_hsl(var(--shadow-color)/0.04)]",
          searching && schedule && "opacity-60 transition-opacity delay-300",
        )}
      >
        {error && !searching ? (
          <EmptyState icon="bi-exclamation-triangle" tone="danger" title={approximate ? "Búsqueda incompleta" : "No hay horarios compatibles"}>
            {error}
          </EmptyState>
        ) : courseCount > 0 && !schedule && searching ? (
          <div className="animate-fade-in [animation-delay:300ms]">
            <EmptyState icon="bi-calendar-week" title="Armando tus opciones">
              <p>Estamos revisando las combinaciones de tus secciones.</p>
            </EmptyState>
          </div>
        ) : courseCount === 0 || !schedule ? (
          <EmptyState icon="bi-calendar-week" title="Tu semana aparecerá aquí">
            <p>Busca tus cursos y agrega las secciones que te sirvan. Generamos todas las combinaciones sin choques.</p>
            <button
              type="button"
              onClick={onGoToSearch}
              className="mt-3 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent-hover lg:hidden"
            >
              Buscar cursos
            </button>
          </EmptyState>
        ) : (
          <>
            <div className="hidden p-2 sm:block sm:p-3">
              <ScheduleCalendar events={events} range={range} onEventClick={onEventClick} />
            </div>
            <div className="sm:hidden">
              <AgendaView schedule={schedule} onSelect={onEventClick} courseOrder={courseOrder} />
            </div>
            <OffGridLists schedule={schedule} courseOrder={courseOrder} onSelect={onEventClick} />
            {summary && <OptionStats optionIndex={optionIndex} summary={summary} />}
          </>
        )}
      </div>
    </div>
  );
}

interface OffGridProps {
  schedule: ScheduledSection[];
  courseOrder: string[];
  onSelect: (info: SelectedEventInfo) => void;
}

/**
 * What the weekly grid can't show, listed under it: sections without a
 * weekly time (theses, practicums) and one-off dated sessions (exams,
 * Saturday workshops), in date order.
 */
const MAX_SESSION_CHIPS = 3;

function OffGridLists({ schedule, courseOrder, onSelect }: OffGridProps) {
  const unscheduled = schedule.filter((s) => s.meetings.length === 0 && !s.sessions?.length);
  // Each date of a section with a few sessions; one summary chip (opening
  // the details, which list every date) for sections with many.
  const sessions = schedule
    .flatMap((section) => {
      const list = section.sessions ?? [];
      if (list.length > MAX_SESSION_CHIPS) {
        return [{ section, first: list[0], key: "all", detail: sessionsSummary(list) }];
      }
      return list.map((m) => ({ section, first: m, key: `${m.startDate}-${m.start}`, detail: sessionLabel(m) }));
    })
    .sort((a, b) => a.first.startDate!.localeCompare(b.first.startDate!) || a.first.start.localeCompare(b.first.start));
  const strip = { courseOrder, onSelect };
  return (
    <>
      <ChipStrip
        {...strip}
        icon="bi-clock-history"
        label="Sin horario fijo"
        items={unscheduled.map((section) => ({
          key: `${section.term}-${section.nrc}`,
          section,
          heading: `${section.courseCode} · ${section.sectionId}`,
          detail: titleCase(section.courseTitle ?? ""),
        }))}
      />
      <ChipStrip
        {...strip}
        icon="bi-calendar-event"
        label="Sesiones con fecha"
        items={sessions.map(({ section, key, detail }) => ({
          key: `${section.term}-${section.nrc}-${key}`,
          section,
          heading: section.courseCode,
          detail,
        }))}
      />
    </>
  );
}

function ChipStrip({
  icon,
  label,
  items,
  courseOrder,
  onSelect,
}: Omit<OffGridProps, "schedule"> & {
  icon: string;
  label: string;
  items: { key: string; section: ScheduledSection; heading: string; detail: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 text-sm">
      <span className="inline-flex items-center gap-1.5 text-fg-secondary">
        <i className={cn("bi", icon)} aria-hidden="true"></i>
        {label}:
      </span>
      {items.map(({ key, section, heading, detail }) => {
        const color = courseColor(courseOrder, section.courseCode);
        return (
          <button
            key={key}
            type="button"
            onClick={() =>
              onSelect({
                section,
                courseCode: section.courseCode,
                courseTitle: section.courseTitle,
                courseCredits: section.courseCredits,
                color,
              })
            }
            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border-l-[3px] px-2.5 py-1 text-left text-xs transition hover:brightness-[0.97]"
            style={{
              borderColor: color,
              background: `color-mix(in srgb, ${color} var(--event-tint), var(--surface))`,
            }}
          >
            <span className="font-semibold">{heading}</span>
            <span className="truncate text-fg-secondary">{detail}</span>
          </button>
        );
      })}
    </div>
  );
}

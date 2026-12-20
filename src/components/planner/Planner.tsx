"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NewsLink } from "@/components/NewsLink";
import { ThemeToggle } from "@/components/ThemeToggle";
import { blockEvents, courseColor, visibleRange } from "@/lib/calendar-events";
import { CBU_SOURCE, type FitSource } from "@/lib/fit-sources";
import { cn } from "@/lib/format";
import { optionHighlights, optionSummary, programSeatNote } from "@/lib/highlights";
import { isProfileEmpty } from "@/lib/reservations";
import { scheduleStats } from "@/lib/preferences";
import {
  loadSavedPlans,
  persistSavedPlans,
  planSignature,
  toSnapshot,
  type PlanSnapshot,
  type SavedPlans,
} from "@/lib/storage";
import { buildShareQuery } from "@/lib/share";
import { coursesInTerm, sortTerms, termsOfCourses } from "@/lib/terms";
import { sectionKey } from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { FitTab } from "./FitTab";
import { CoursesTab } from "./CoursesTab";
import { DetailsDrawer } from "./DetailsDrawer";
import { PeriodMenu } from "./PeriodMenu";
import { PlanControl } from "./PlanControl";
import { PlansModal } from "./PlansModal";
import { SearchTab } from "./SearchTab";
import { useCompanions } from "./useCompanions";
import { useCourseSearch } from "./useCourseSearch";
import { useFitCourses } from "./useFitCourses";
import { useProfile } from "./useProfile";
import { usePlanner } from "./usePlanner";
import { useReservations } from "./useReservations";

type SidebarTab = "search" | "courses" | "fit";

const SIDEBAR_TABS: { id: SidebarTab; label: string; icon: string }[] = [
  { id: "search", label: "Buscar", icon: "bi-search" },
  { id: "courses", label: "Mis cursos", icon: "bi-bookmark-check" },
  { id: "fit", label: "Encajan", icon: "bi-stars" },
];

/**
 * Desktop: sidebar (search / my courses / what fits) next to a large calendar.
 * Phones: one view at a time, switched from a bottom tab bar.
 */
export function Planner() {
  const planner = usePlanner();
  const companions = useCompanions(planner.selectedCodes, planner.selectionTerm);
  const search = useCourseSearch();
  const [fitSource, setFitSource] = useState<FitSource>(CBU_SOURCE);
  const fit = useFitCourses(fitSource, planner.schedules.length > 0);
  const [tab, setTab] = useState<SidebarTab>("search");
  const [mobileCalendar, setMobileCalendar] = useState(false);
  const [planSaveFailed, setPlanSaveFailed] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [savedPlans, setSavedPlans] = useState<SavedPlans>({});
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);

  const { schedules, scheduleIndex, goToSchedule, selection, setSelectedEvent } = planner;
  const courseCount = planner.selectedCodes.length;

  // The catalog may publish several terms at once; work on one at a time.
  // A non-empty selection pins the term; otherwise use the user's pick or the newest term seen.
  const optionStats = useMemo(() => schedules.map(scheduleStats), [schedules]);
  const highlights = useMemo(() => optionHighlights(optionStats), [optionStats]);
  const profile = useProfile();
  // Seats per program only matter once the student says who they are.
  const optionQuotas = useReservations(isProfileEmpty(profile.profile) ? [] : (schedules[scheduleIndex] ?? []));
  const summary = useMemo(() => {
    const schedule = schedules[scheduleIndex];
    if (!schedule || !optionStats[scheduleIndex]) return null;
    const base = optionSummary(schedule, optionStats[scheduleIndex]);
    const programNote = programSeatNote(schedule, optionQuotas, profile.profile);
    if (!programNote) return base;
    // It's the precise version of the plain seat warning, so it replaces it.
    return { ...base, notes: [programNote, ...base.notes.filter((n) => n.icon !== "bi-people")] };
  }, [schedules, scheduleIndex, optionStats, optionQuotas, profile.profile]);
  const knownTerms = useMemo(
    () =>
      sortTerms([
        ...termsOfCourses(search.courses),
        ...termsOfCourses(fit.courses),
        ...(planner.selectionTerm ? [planner.selectionTerm] : []),
      ]),
    [search.courses, fit.courses, planner.selectionTerm],
  );
  const activeTerm =
    planner.selectionTerm ??
    (chosenTerm && knownTerms.includes(chosenTerm) ? chosenTerm : (knownTerms[0] ?? null));
  const visibleCourses = useMemo(
    () => coursesInTerm(search.courses, activeTerm),
    [search.courses, activeTerm],
  );

  // Fit the calendar to every candidate section so switching options doesn't resize it.
  const { preferences } = planner;
  const range = useMemo(
    () =>
      visibleRange(
        Object.values(selection.sections).flat(),
        preferences.blocks.map((b) => ({ day: b.day, start: b.start, end: b.end, location: "" })),
      ),
    [selection, preferences.blocks],
  );
  const events = useMemo(
    () => [...planner.events, ...blockEvents(preferences.blocks)],
    [planner.events, preferences.blocks],
  );

  const selectedCount = useCallback(
    (code: string) => selection.sections[code]?.length ?? 0,
    [selection],
  );
  const colorFor = useCallback(
    (code: string) => (selection.sections[code] ? courseColor(Object.keys(selection.sections), code) : undefined),
    [selection],
  );

  const showTab = (next: SidebarTab) => {
    setTab(next);
    setMobileCalendar(false);
  };

  const openPlans = () => {
    setSavedPlans(loadSavedPlans());
    setPlansOpen(true);
  };

  const currentSnapshot = useCallback(
    (): PlanSnapshot => ({
      selectedSectionsByCourse: selection.sections,
      selectedCoursesMeta: selection.meta,
      selectedScheduleIndex: scheduleIndex,
      selectedOption: schedules[scheduleIndex]?.map(sectionKey),
      courseGroups: selection.groups ?? [],
      pinnedSections: selection.pins ?? {},
    }),
    [selection, schedules, scheduleIndex],
  );

  const loadPlan = (name: string, snapshot: PlanSnapshot) => {
    const normalized = toSnapshot(snapshot);
    if (normalized) {
      planner.loadSnapshot(normalized);
      planner.setActivePlan(name);
    }
    setPlansOpen(false);
    setMobileCalendar(true);
  };

  // Saved plans are needed up front to tell whether the open plan has changes.
  const plansLoaded = useRef(false);
  useEffect(() => {
    if (plansLoaded.current) return;
    plansLoaded.current = true;
    setSavedPlans(loadSavedPlans());
  }, []);

  const activePlan = planner.activePlan && savedPlans[planner.activePlan] ? planner.activePlan : null;
  const dirty = !!activePlan && planSignature(savedPlans[activePlan]) !== planSignature(currentSnapshot());

  /** Overwrites the open plan, or asks for a name when there is none. */
  const savePlan = () => {
    if (!activePlan) {
      openPlans();
      return;
    }
    const next = { ...savedPlans, [activePlan]: { ...currentSnapshot(), savedAt: new Date().toISOString() } };
    const saved = persistSavedPlans(next);
    setPlanSaveFailed(!saved);
    if (saved) setSavedPlans(next);
  };

  const closeDetails = useCallback(() => setSelectedEvent(null), [setSelectedEvent]);

  const fitContext = useMemo(() => ({
    preferences, meta: selection.meta, groups: selection.groups ?? [], pins: selection.pins ?? {},
  }), [preferences, selection]);
  const sidebarContent = {
    search: (
      <SearchTab
        fitContext={fitContext}
        search={search}
        courses={visibleCourses}
        schedule={planner.searching ? null : planner.currentSchedule}
        term={activeTerm}
        selectedCount={selectedCount}
        colorFor={colorFor}
        isSectionSelected={planner.isSectionSelected}
        onToggleSection={planner.toggleSection}
        onAddSections={planner.addSections}
        onRemoveCourse={planner.removeCourse}
      />
    ),
    courses: (
      <CoursesTab
        selection={selection}
        totalCredits={planner.totalCredits}
        term={planner.selectionTerm}
        onSearchFor={(code) => {
          search.searchFor(code);
          showTab("search");
        }}
        onRemoveSection={planner.removeSection}
        onRemoveCourse={planner.removeCourse}
        onGoToSearch={() => showTab("search")}
        groups={planner.groups}
        onGroupsChange={planner.setGroups}
        companions={companions}
        onAddCourse={(course) => planner.addSections(course, false)}
        pins={planner.pins}
        onTogglePin={planner.togglePin}
      />
    ),
    fit: (
      <FitTab
        fitContext={fitContext}
        source={fitSource}
        onSourceChange={setFitSource}
        fit={fit}
        term={activeTerm}
        optionNumber={scheduleIndex + 1}
        schedule={planner.searching ? null : planner.currentSchedule}
        selectedCount={selectedCount}
        colorFor={colorFor}
        isSectionSelected={planner.isSectionSelected}
        onToggleSection={planner.toggleSection}
      />
    ),
  }[tab];

  const tabBadge = (id: SidebarTab) => (id === "courses" && courseCount > 0 ? courseCount : null);

  return (
    <div className="flex h-dvh flex-col bg-bg tabular-nums">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link href="/" className="group flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-surface-hover">
            {/* Cropped to the mascot so it reads at header size. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/peluche-mark.png"
              alt=""
              className="size-9 transition-transform group-hover:-rotate-6 motion-reduce:transition-none"
            />
            {/* The mascot alone links home on phones, so the plan controls fit. */}
            <span className="sr-only font-extrabold tracking-tight sm:not-sr-only">Senéhorario</span>
          </Link>
          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true"></span>
          {/* What you're working on: the period and the plan. */}
          <div className="flex min-w-0 items-center gap-1.5">
            {activeTerm && (
              <PeriodMenu terms={knownTerms} active={activeTerm} locked={courseCount > 0} onChange={setChosenTerm} />
            )}
            <PlanControl
              name={activePlan}
              dirty={dirty}
              hasCourses={courseCount > 0}
              onOpen={openPlans}
              savingDisabled={planner.searching}
              onSave={savePlan}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <NewsLink />
          <ThemeToggle />
        </div>
      </header>

      {(planner.saveFailed || planSaveFailed) && (
        <p role="alert" className="bg-surface px-4 py-2 text-sm text-danger">
          No pudimos guardar tus cambios. Revisa el espacio y los permisos del navegador antes de cerrar la pestaña.
        </p>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside
          className={cn(
            "min-h-0 w-full flex-col border-border bg-surface lg:flex lg:w-[400px] lg:shrink-0 lg:border-r",
            mobileCalendar ? "hidden" : "flex",
          )}
        >
          <nav className="hidden shrink-0 gap-1 border-b border-border p-2 lg:flex" aria-label="Secciones del planificador">
            {SIDEBAR_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => showTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold whitespace-nowrap transition",
                  tab === t.id ? "bg-accent-soft text-fg" : "text-fg-secondary hover:bg-surface-hover hover:text-fg",
                )}
              >
                <i className={`bi ${t.icon}`} aria-hidden="true"></i>
                {t.label}
                {tabBadge(t.id) && (
                  <span
                    key={tabBadge(t.id)}
                    className="animate-bump rounded-full bg-accent px-1.5 text-2xs leading-4 font-extrabold text-on-accent"
                  >
                    {tabBadge(t.id)}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto pb-20 lg:pb-0">{sidebarContent}</div>
        </aside>

        {/* Calendar */}
        <main
          className={cn(
            "scrollbar-thin min-w-0 flex-1 overflow-y-auto pb-20 lg:block lg:pb-0",
            mobileCalendar ? "block" : "hidden",
          )}
        >
          <CalendarView
            courseCount={planner.courseCount}
            courseOrder={planner.selectedCodes}
            totalCredits={planner.totalCredits}
            term={planner.selectionTerm}
            optionCount={schedules.length}
            optionIndex={scheduleIndex}
            truncated={planner.truncated}
            approximate={planner.approximate}
            searching={planner.searching}
            onOptionChange={goToSchedule}
            schedule={planner.currentSchedule}
            events={events}
            range={range}
            error={planner.scheduleError}
            onEventClick={setSelectedEvent}
            onGoToSearch={() => showTab("search")}
            refreshing={planner.refreshing}
            verifiedAt={planner.verifiedAt}
            notice={planner.notice}
            onDismissNotice={planner.dismissNotice}
            shareQuery={
              courseCount > 0 && planner.selectionTerm
                ? buildShareQuery(
                    selection.sections,
                    planner.selectionTerm,
                    scheduleIndex,
                    planner.groups,
                    planner.pins,
                    planner.currentSchedule?.map((s) => s.nrc),
                  )
                : null
            }
            preferences={preferences}
            highlights={highlights}
            summary={summary}
            onPreferencesChange={planner.setPreferences}
            profile={profile}
          />
        </main>
      </div>

      {/* Phone tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Secciones del planificador"
      >
        <MobileTab icon="bi-search" label="Buscar" active={!mobileCalendar && tab === "search"} onClick={() => showTab("search")} />
        <MobileTab
          icon="bi-bookmark-check"
          label="Mis cursos"
          badge={tabBadge("courses")}
          active={!mobileCalendar && tab === "courses"}
          onClick={() => showTab("courses")}
        />
        <MobileTab
          icon="bi-calendar-week"
          label="Horario"
          badge={schedules.length > 0 ? schedules.length : null}
          active={mobileCalendar}
          onClick={() => setMobileCalendar(true)}
        />
        <MobileTab icon="bi-stars" label="Encajan" active={!mobileCalendar && tab === "fit"} onClick={() => showTab("fit")} />
      </nav>

      <DetailsDrawer
        event={planner.selectedEvent}
        onClose={closeDetails}
        pins={planner.pins}
        onTogglePin={planner.togglePin}
        profile={profile.profile}
      />

      <PlansModal
        open={plansOpen}
        plans={savedPlans}
        onPlansChange={(plans) => {
          setPlanSaveFailed(false);
          setSavedPlans(plans);
        }}
        currentSnapshot={currentSnapshot}
        canSave={!planner.searching && courseCount > 0}
        onLoad={loadPlan}
        activePlan={activePlan}
        onSaved={planner.setActivePlan}
        onRemoved={(name) => name === planner.activePlan && planner.setActivePlan(null)}
        onClose={() => setPlansOpen(false)}
      />
    </div>
  );
}

function MobileTab({
  icon,
  label,
  active,
  badge,
  onClick,
}: {
  icon: string;
  label: string;
  active: boolean;
  badge?: number | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex flex-col items-center gap-0.5 py-2 text-2xs font-semibold transition",
        active ? "text-fg" : "text-fg-muted",
      )}
    >
      <span className={cn("grid h-7 w-12 place-items-center rounded-full text-base transition", active && "bg-accent-soft")}>
        <i className={`bi ${icon}`} aria-hidden="true"></i>
      </span>
      {label}
      {badge != null && (
        <span
          key={badge}
          className="absolute top-1 left-1/2 ml-2 animate-bump rounded-full bg-accent px-1.5 text-2xs leading-4 font-extrabold text-on-accent"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}

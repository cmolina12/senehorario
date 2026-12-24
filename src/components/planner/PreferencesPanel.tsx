"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton, Popover } from "@/components/ui";
import { cn, dayLabel, dayName, shortRange, timeLabel, WEEK_DAYS } from "@/lib/format";
import {
  DEFAULT_PREFERENCES,
  SORT_OPTIONS,
  activeFilterCount,
  type Preferences,
} from "@/lib/preferences";
import * as api from "@/lib/api";
import { FACULTIES, LEVELS, MAX_MY_PROGRAMS, programName, type Level } from "@/lib/reservations";
import type { DayOfWeek } from "@/lib/types";
import type { ProfileState } from "./useProfile";

// Half-hour steps from 06:00 to 22:00.
const TIMES = Array.from({ length: 33 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${minutes % 60 === 0 ? "00" : "30"}`;
});

const selectClass =
  "h-9 w-full appearance-none rounded-lg border border-border bg-surface px-2.5 text-sm text-fg focus:border-accent focus:outline-none";

function Select({
  value,
  onChange,
  children,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <span className="relative block">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        {children}
      </select>
      <i
        className="bi bi-chevron-down pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-2xs text-fg-muted"
        aria-hidden="true"
      ></i>
    </span>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-xs font-semibold text-fg-muted">{children}</h3>;
}

export function PreferencesPanel({
  value,
  onChange,
  profile,
  term,
}: {
  value: Preferences;
  onChange: (next: Preferences) => void;
  profile: ProfileState;
  /** For the department list in "Programa". */
  term: string | null;
}) {
  const [draft, setDraft] = useState({ day: "MONDAY" as DayOfWeek, start: "12:00", end: "13:00", label: "" });
  const update = (patch: Partial<Preferences>) => onChange({ ...value, ...patch });
  const filters = activeFilterCount(value);
  const draftValid = draft.start < draft.end;

  const toggleDay = (day: DayOfWeek) =>
    update({
      freeDays: value.freeDays.includes(day) ? value.freeDays.filter((d) => d !== day) : [...value.freeDays, day],
    });

  const addBlock = () => {
    if (!draftValid) return;
    update({
      blocks: [
        ...value.blocks,
        { id: `${Date.now()}`, day: draft.day, start: draft.start, end: draft.end, label: draft.label.trim() || undefined },
      ],
    });
    setDraft((d) => ({ ...d, label: "" }));
  };

  return (
    <Popover icon="bi-sliders" label="Preferencias" badge={filters} panelClassName="w-[22rem] max-h-[75dvh] overflow-y-auto">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Preferencias</p>
          {(filters > 0 || value.sort !== "default") && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_PREFERENCES)}
              className="text-xs font-semibold text-fg-muted underline-offset-2 hover:text-fg hover:underline"
            >
              Restablecer
            </button>
          )}
        </div>

        <section>
          <Heading>Ordenar opciones por</Heading>
          <div className="flex flex-wrap gap-1.5">
            {SORT_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={value.sort === o.value}
                onClick={() => update({ sort: o.value })}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-semibold transition",
                  value.sort === o.value
                    ? "border-accent bg-accent text-on-accent"
                    : "border-border text-fg-secondary hover:border-border-strong hover:text-fg",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <Heading>Horario</Heading>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1.5 text-xs text-fg-secondary">
              No antes de
              <Select
                label="No antes de"
                value={value.earliestStart ?? ""}
                onChange={(v) => update({ earliestStart: v || null })}
              >
                <option value="">Sin límite</option>
                {TIMES.filter((t) => t <= "12:00").map((t) => (
                  <option key={t} value={t}>
                    {timeLabel(t)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-fg-secondary">
              No después de
              <Select
                label="No después de"
                value={value.latestEnd ?? ""}
                onChange={(v) => update({ latestEnd: v || null })}
              >
                <option value="">Sin límite</option>
                {TIMES.filter((t) => t >= "12:00").map((t) => (
                  <option key={t} value={t}>
                    {timeLabel(t)}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </section>

        <section>
          <Heading>Días libres</Heading>
          <div className="flex gap-1.5">
            {WEEK_DAYS.map((day) => {
              const active = value.freeDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  title={dayName(day)}
                  onClick={() => toggleDay(day)}
                  className={cn(
                    "h-9 flex-1 rounded-lg border text-xs font-semibold transition",
                    active
                      ? "border-accent bg-accent text-on-accent"
                      : "border-border text-fg-secondary hover:border-border-strong hover:text-fg",
                  )}
                >
                  {dayLabel(day)}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <Heading>Bloques de tiempo</Heading>
          {value.blocks.length > 0 && (
            <ul className="mb-2 divide-y divide-border rounded-xl border border-border">
              {value.blocks.map((b) => (
                <li key={b.id} className="flex items-center gap-2 py-1.5 pr-1 pl-3 text-sm">
                  <span className="w-20 shrink-0 font-semibold">{dayName(b.day)}</span>
                  <span className="text-fg-secondary">
                    {shortRange(b.start, b.end)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-fg-muted">{b.label}</span>
                  <IconButton
                    icon="bi-x-lg"
                    label="Quitar bloque"
                    className="size-7 text-xs hover:text-danger"
                    onClick={() => update({ blocks: value.blocks.filter((x) => x.id !== b.id) })}
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-2 rounded-xl bg-surface-alt p-2.5">
            <Select label="Día" value={draft.day} onChange={(v) => setDraft((d) => ({ ...d, day: v as DayOfWeek }))}>
              {WEEK_DAYS.map((day) => (
                <option key={day} value={day}>
                  {dayName(day)}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-1.5">
              <Select label="Desde" value={draft.start} onChange={(v) => setDraft((d) => ({ ...d, start: v }))}>
                {TIMES.map((t) => (
                  <option key={t} value={t}>
                    {timeLabel(t)}
                  </option>
                ))}
              </Select>
              <Select label="Hasta" value={draft.end} onChange={(v) => setDraft((d) => ({ ...d, end: v }))}>
                {TIMES.map((t) => (
                  <option key={t} value={t}>
                    {timeLabel(t)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draft.label}
                onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
                onKeyDown={(e) => e.key === "Enter" && addBlock()}
                placeholder="Nombre (opcional): trabajo, almuerzo…"
                aria-label="Nombre del bloque"
                maxLength={30}
                className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2.5 text-sm placeholder:text-fg-muted focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={addBlock}
                disabled={!draftValid}
                className="h-9 shrink-0 rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
              >
                Agregar
              </button>
            </div>
            {!draftValid && <p className="text-xs text-danger">La hora final debe ser después de la inicial.</p>}
          </div>
        </section>

        <ProfileSection profile={profile} term={term} />
      </div>
    </Popover>
  );
}

/**
 * Level, faculty and programs, so the seats-per-program view can tell which
 * reserved group a student's seat comes from. All optional, kept in the browser.
 */
function ProfileSection({ profile: { profile, update, toggleProgram }, term }: { profile: ProfileState; term: string | null }) {
  const [query, setQuery] = useState("");
  const [departments, setDepartments] = useState<{ code: string; name: string }[]>([]);

  useEffect(() => {
    if (!term) return;
    api
      .getDepartments(term)
      .then((list) => setDepartments(list.map((d) => ({ code: d.code, name: programName(d.name) }))))
      .catch(() => {});
  }, [term]);

  // Departments plus any program seen in a class's reserved seats this session.
  const options = [
    ...departments,
    ...api
      .programsSeen()
      .filter((p) => !departments.some((d) => d.code === p.code))
      .map((p) => ({ code: p.code, name: programName(p.name) })),
  ];
  const typed = fold(query.trim());
  // Codes first ("isi" -> ISIS), then names that start a word, then any name match.
  const rank = (d: { code: string; name: string }) => {
    const name = fold(d.name);
    if (d.code.toLowerCase().startsWith(typed)) return 0;
    if (name.split(/[\s.]+/).some((w) => w.startsWith(typed))) return 1;
    return name.includes(typed) ? 2 : 3;
  };
  const matches = typed
    ? options
        .filter((d) => !profile.programs.some((p) => p.code === d.code) && rank(d) < 3)
        .sort((a, b) => rank(a) - rank(b))
        .slice(0, 5)
    : [];
  // The section sits at the end of a scrolling panel: bring the results into view.
  const results = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // A block, not an expression: newer browsers return a promise from scrollIntoView,
    // and React would take it for a cleanup function.
    results.current?.scrollIntoView({ block: "nearest" });
  }, [matches.length]);
  const full = profile.programs.length >= MAX_MY_PROGRAMS;

  return (
    <section>
      <Heading>Mi perfil</Heading>
      <p className="mb-2 text-xs text-fg-secondary">
        Algunas clases reservan cupos por programa, facultad o nivel. Con esto te mostramos los que de verdad puedes usar.
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        <Select label="Nivel" value={profile.level} onChange={(v) => update({ level: v as Level })}>
          <option value="">Nivel</option>
          {LEVELS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </Select>
        <Select label="Facultad" value={profile.faculty} onChange={(v) => update({ faculty: v })}>
          <option value="">Facultad</option>
          {FACULTIES.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {profile.programs.map((p) => (
          <span key={p.code} className="inline-flex h-7 items-center gap-1 rounded-full bg-accent-soft pr-1 pl-3 text-xs font-semibold">
            {p.name}
            <button
              type="button"
              aria-label={`Quitar ${p.name}`}
              onClick={() => toggleProgram(p)}
              className="grid size-5 place-items-center rounded-full text-fg-muted transition hover:bg-fg/10 hover:text-fg"
            >
              <i className="bi bi-x text-sm leading-none" aria-hidden="true"></i>
            </button>
          </span>
        ))}
      </div>
      {!full && (
        <div className="mt-1.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) {
                toggleProgram(matches[0]);
                setQuery("");
              }
            }}
            placeholder={profile.programs.length ? "Otro programa (doble programa)" : "Tu programa, por ejemplo IIND o derecho"}
            aria-label="Agregar programa"
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm placeholder:text-fg-muted focus:border-accent focus:outline-none"
          />
          {matches.length > 0 && (
            <ul ref={results} className="mt-1.5 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {matches.map((d) => (
                <li key={d.code}>
                  <button
                    type="button"
                    onClick={() => {
                      toggleProgram(d);
                      setQuery("");
                    }}
                    className="flex w-full items-baseline gap-3 px-3 py-2 text-left text-sm transition hover:bg-surface-hover"
                  >
                    <span className="w-12 shrink-0 font-semibold">{d.code}</span>
                    <span className="min-w-0 truncate text-fg-secondary">{d.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {typed && matches.length === 0 && departments.length > 0 && (
            <p className="mt-1 text-xs text-fg-muted">
              No está en la lista. Si abres una clase que reserva cupos para tu programa, aparecerá aquí.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/** Lower case without accents, so "Ingeniería" matches "ingenieria". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

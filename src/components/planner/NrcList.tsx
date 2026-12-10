"use client";

import { useState } from "react";
import { Popover } from "@/components/ui";
import { courseColor } from "@/lib/calendar-events";
import { copyText } from "@/lib/clipboard";
import { cn, splitCourseCode, titleCase } from "@/lib/format";
import type { ScheduledSection } from "@/lib/types";

type Mode = "plan" | "register";

const cycle = (s: ScheduledSection) => (s.ptrm === "8A" || s.ptrm === "8B" ? ` (${s.ptrm})` : "");

/**
 * The option on screen, ready for Banner. Most students build a plan there
 * first (search by Materia and Número de curso, then pick the section), and
 * on registration day enter NRCs; each mode shows what that screen asks for.
 */
export function NrcList({
  schedule,
  optionNumber,
  courseOrder,
}: {
  schedule: ScheduledSection[];
  optionNumber: number;
  courseOrder: string[];
}) {
  const [mode, setMode] = useState<Mode>("plan");
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    }
  };

  // A course and its complementaria (MBIO1100 + MBIO1100C) go into Banner together.
  const codes = new Set(schedule.map((s) => s.courseCode));
  const pairs = [...codes].filter((c) => codes.has(`${c}C`));

  const allText =
    mode === "plan"
      ? schedule
          .map((s) => {
            const { subject, number } = splitCourseCode(s.courseCode);
            return `${subject} ${number} · Sección ${s.sectionId}${cycle(s)} · NRC ${s.nrc}`;
          })
          .join("\n")
      : schedule.map((s) => `${s.courseCode} · Sección ${s.sectionId}${cycle(s)}: ${s.nrc}`).join("\n");

  return (
    <Popover icon="bi-clipboard-check" label="NRCs" panelClassName="w-[22rem]">
      <p className="text-sm font-semibold">Llevar la opción {optionNumber} a Banner</p>

      <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-surface-inset p-1" role="tablist" aria-label="Qué vas a hacer en Banner">
        {(
          [
            ["plan", "Planear"],
            ["register", "Inscribir"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "rounded-md py-1 text-xs font-semibold transition",
              mode === value ? "bg-surface text-fg shadow-sm" : "text-fg-secondary hover:text-fg",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <details className="group mt-2.5 text-xs text-fg-secondary">
        <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-fg-secondary hover:text-fg">
          <i className="bi bi-chevron-right text-2xs transition-transform group-open:rotate-90" aria-hidden="true"></i>
          Cómo hacerlo en Banner
        </summary>
        {mode === "plan" ? (
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>En Banner, entra a Inscripción, elige el periodo y luego Seleccionar un plan.</li>
            <li>En Planificar, escribe la materia y el número de curso, y busca.</li>
            <li>Agrega la sección con el NRC que ves aquí.</li>
            <li>Al terminar, toca Guardar plan. El día de la inscripción puedes inscribirte desde ese plan.</li>
          </ol>
        ) : (
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>El día de tu inscripción, entra a Inscripción y elige el periodo.</li>
            <li>Abre la opción para ingresar NRC y pega uno por casilla.</li>
            <li>Agrégalos al resumen y envía.</li>
          </ol>
        )}
      </details>

      {pairs.length > 0 && (
        <p className="mt-2 flex gap-1.5 text-xs text-fg-secondary">
          <i className="bi bi-link-45deg mt-px text-fg-muted" aria-hidden="true"></i>
          <span>
            {pairs.map((c) => `${c} y ${c}C`).join(", ")} van juntas: agrégalas en el mismo paso.
          </span>
        </p>
      )}

      <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
        {schedule.map((s) => {
          const key = `${s.term}-${s.nrc}`;
          const { subject, number } = splitCourseCode(s.courseCode);
          return (
            <li key={key} className="flex items-center gap-2.5 py-2 pr-1.5 pl-3">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: courseColor(courseOrder, s.courseCode) }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                {mode === "plan" ? (
                  <p className="text-sm">
                    <span className="font-semibold">{subject}</span>{" "}
                    <CopyChip label={number} done={copied === `${key}-n`} onCopy={() => copy(`${key}-n`, number)} title="Copiar número de curso" />
                    <span className="ml-1.5 text-xs text-fg-muted">
                      Sec. {s.sectionId}
                      {cycle(s)}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm font-semibold">
                    {s.courseCode} · Sección {s.sectionId}
                    {cycle(s) && <span className="ml-1 text-xs font-normal text-fg-muted">{s.ptrm}</span>}
                  </p>
                )}
                <p className="truncate text-xs text-fg-muted">{titleCase(s.courseTitle ?? "")}</p>
              </div>
              {mode === "plan" ? (
                // In the plan, the NRC tells which of Banner's results to pick.
                <span className="shrink-0 text-xs text-fg-muted tabular-nums">NRC {s.nrc}</span>
              ) : (
                <CopyChip label={s.nrc} done={copied === key} onCopy={() => copy(key, s.nrc)} title="Copiar NRC" mono />
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => copy("all", allText)}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
      >
        <i className={cn("bi", copied === "all" ? "bi-check-lg" : "bi-copy")} aria-hidden="true"></i>
        {copied === "all" ? "¡Copiado!" : mode === "plan" ? "Copiar la lista" : "Copiar todos los NRC"}
      </button>
    </Popover>
  );
}

function CopyChip({
  label,
  done,
  onCopy,
  title,
  mono = false,
}: {
  label: string;
  done: boolean;
  onCopy: () => void;
  title: string;
  mono?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onCopy}
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-sm font-semibold transition",
        mono && "font-mono",
        done ? "bg-success/15 text-success" : "hover:bg-surface-hover",
      )}
    >
      {label}
      <i
        key={done ? "done" : "idle"}
        className={cn("bi inline-block text-xs", done ? "bi-check-lg animate-bump" : "bi-copy text-fg-muted")}
        aria-hidden="true"
      ></i>
    </button>
  );
}

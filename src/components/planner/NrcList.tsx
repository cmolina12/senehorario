"use client";

import { useState } from "react";
import { Popover } from "@/components/ui";
import { courseColor } from "@/lib/calendar-events";
import { copyText } from "@/lib/clipboard";
import { cn, titleCase } from "@/lib/format";
import type { ScheduledSection } from "@/lib/types";

const cycle = (s: ScheduledSection) => (s.ptrm === "8A" || s.ptrm === "8B" ? ` (${s.ptrm})` : "");

/**
 * The option on screen, ready for Banner. One list for both uses: the course
 * code goes into Planificar's "Buscar" when building a plan (then you pick the
 * section shown here), and the NRC goes into its box on registration day.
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
  const allText = schedule.map((s) => `${s.courseCode} · Sección ${s.sectionId}${cycle(s)}: ${s.nrc}`).join("\n");

  return (
    <Popover icon="bi-clipboard-check" label="NRCs" panelClassName="w-[22rem]">
      <p className="text-sm font-semibold">Llevar la opción {optionNumber} a Banner</p>
      <dl className="mt-2 space-y-1 text-xs text-fg-secondary">
        <div>
          <dt className="inline font-semibold text-fg">Para planear:</dt>{" "}
          <dd className="inline">copia el código, pégalo en Buscar y agrega la sección que ves aquí.</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-fg">Para inscribir:</dt> <dd className="inline">copia el NRC y pégalo en su casilla.</dd>
        </div>
      </dl>

      <details className="group mt-2 text-xs text-fg-secondary">
        <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-fg-secondary hover:text-fg">
          <i className="bi bi-chevron-right text-2xs transition-transform group-open:rotate-90" aria-hidden="true"></i>
          Paso a paso en Banner
        </summary>
        <p className="mt-1.5 font-semibold text-fg-secondary">Planear (antes de la inscripción)</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          <li>Entra a Inscripción, elige el periodo y luego Seleccionar un plan.</li>
          <li>En Planificar, pega el código en Buscar. Banner puede tardar un poco.</li>
          <li>Agrega la sección que ves aquí y, al terminar, toca Guardar plan.</li>
        </ol>
        <p className="mt-2 font-semibold text-fg-secondary">Inscribir (el día de tu inscripción)</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          <li>Inscríbete desde tu plan o abre la opción para ingresar NRC.</li>
          <li>Pega un NRC por casilla, agrégalos al resumen y envía.</li>
        </ol>
      </details>

      {pairs.length > 0 && (
        <p className="mt-2 flex gap-1.5 text-xs text-fg-secondary">
          <i className="bi bi-link-45deg mt-px text-fg-muted" aria-hidden="true"></i>
          <span>{pairs.map((c) => `${c} y ${c}C`).join(", ")} van juntas: agrégalas en el mismo paso.</span>
        </p>
      )}

      <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
        {schedule.map((s) => {
          const key = `${s.term}-${s.nrc}`;
          return (
            <li key={key} className="flex items-center gap-2 py-2 pr-1.5 pl-3">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: courseColor(courseOrder, s.courseCode) }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-sm">
                  <CopyChip label={s.courseCode} done={copied === `${key}-c`} onCopy={() => copy(`${key}-c`, s.courseCode)} title="Copiar código" />
                  <span className="text-fg-secondary">
                    · Sección {s.sectionId}
                    {cycle(s) && <span className="ml-1 text-xs text-fg-muted">{s.ptrm}</span>}
                  </span>
                </p>
                <p className="truncate pl-1.5 text-xs text-fg-muted">{titleCase(s.courseTitle ?? "")}</p>
              </div>
              <CopyChip label={s.nrc} done={copied === key} onCopy={() => copy(key, s.nrc)} title="Copiar NRC" mono />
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
        {copied === "all" ? "¡Copiados!" : "Copiar todos los NRC"}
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

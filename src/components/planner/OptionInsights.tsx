import type { Highlight } from "@/lib/highlights";
import { FilterChip } from "./filters";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: string[];
  onOptionChange: (index: number) => void;
}

/**
 * Above the calendar: the options that win at something ("Menos días",
 * "Menos huecos"…), each a shortcut to it, and a few lines about the option
 * on screen.
 */
export function OptionInsights({ highlights, optionIndex, summary, onOptionChange }: Props) {
  if (highlights.length === 0 && summary.length === 0) return null;
  const current = highlights.find((h) => h.index === optionIndex);
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card" aria-label="Resumen de opciones">
      {highlights.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm text-fg-secondary">
            <i className="bi bi-stars" aria-hidden="true"></i>
            Destacadas:
          </span>
          {highlights.map((h) => (
            <FilterChip
              key={h.index}
              active={h.index === optionIndex}
              onClick={() => onOptionChange(h.index)}
              title={`Ir a la opción ${h.index + 1}`}
            >
              {h.labels.join(" · ")}
              <span className="font-normal opacity-75">· {h.index + 1}</span>
            </FilterChip>
          ))}
        </div>
      )}
      {summary.length > 0 && (
        <div className="text-sm">
          <p className="font-semibold">
            Opción {optionIndex + 1}
            {current && <span className="font-normal text-fg-secondary"> · {current.labels.join(", ").toLowerCase()}</span>}
          </p>
          <ul className="mt-1 grid gap-x-6 gap-y-0.5 text-fg-secondary sm:grid-cols-2">
            {summary.map((line) => (
              <li key={line} className="flex gap-1.5">
                <i className="bi bi-dot -mx-1 text-fg-muted" aria-hidden="true"></i>
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

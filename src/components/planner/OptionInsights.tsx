import { cn } from "@/lib/format";
import type { Highlight, SummaryFact } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: SummaryFact[];
}

/**
 * A short card above the calendar about the option on screen: what it wins
 * among all the options ("Recomendada", "Menos días"…) as badges, then facts
 * about its week, with the ones to watch out for in the warning color.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (summary.length === 0) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <div
      className="space-y-2 rounded-2xl border border-border bg-surface px-4 py-2.5 text-sm shadow-card"
      role="note"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      {wins.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {wins.map((label) => (
            <span
              key={label}
              className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent-hover"
            >
              <i className="bi bi-star-fill text-[0.7rem]" aria-hidden="true"></i>
              {label}
            </span>
          ))}
        </div>
      )}
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-fg-secondary">
        {summary.map((fact) => (
          <li
            key={fact.text}
            className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", fact.warn && "font-medium text-warning")}
          >
            <i className={cn("bi", fact.icon, !fact.warn && "text-fg-muted")} aria-hidden="true"></i>
            {fact.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

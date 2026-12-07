import { cn } from "@/lib/format";
import type { Highlight, SummaryFact } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: SummaryFact[];
}

/**
 * A short card above the calendar about the option on screen: what it wins
 * among all the options ("Recomendada", "Menos días"…) as one badge, a divider,
 * then facts about its week, with the ones to watch out for in the warning
 * color. Phones stack the two parts.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (summary.length === 0) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <div
      className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm shadow-card sm:flex-row sm:items-center sm:justify-center sm:gap-4 sm:px-5"
      role="note"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      {wins.length > 0 && (
        <div className="shrink-0 sm:border-r sm:border-border sm:pr-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-on-accent dark:bg-accent/15 dark:text-accent-hover">
            <i className="bi bi-star-fill text-[0.7rem]" aria-hidden="true"></i>
            {wins.join(" · ")}
          </span>
        </div>
      )}
      <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-fg-secondary">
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

import { cn } from "@/lib/format";
import type { Highlight, SummaryFact } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: SummaryFact[];
}

/**
 * A short strip above the calendar about the option on screen: what it wins
 * among all the options ("Recomendada", "Menos días"…), then facts about its
 * week, with the ones to watch out for in the warning color.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (summary.length === 0) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <div
      className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl border border-border bg-surface px-4 py-2.5 text-sm text-fg-secondary shadow-card"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
      role="note"
    >
      {wins.map((label) => (
        <span key={label} className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-accent-hover">
          <i className="bi bi-star-fill text-[0.75em]" aria-hidden="true"></i>
          {label}
        </span>
      ))}
      {summary.map((fact) => (
        <span key={fact.text} className={cn("whitespace-nowrap", fact.warn && "font-medium text-warning")}>
          {fact.warn && <i className="bi bi-exclamation-triangle-fill mr-1 text-[0.8em]" aria-hidden="true"></i>}
          {fact.text}
        </span>
      ))}
    </div>
  );
}

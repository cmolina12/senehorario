import { cn } from "@/lib/format";
import type { Highlight, OptionSummary } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: OptionSummary | null;
}

/**
 * Card above the calendar about the option on screen: its days, gaps and
 * hours as three stats, what it wins among all the options as small pills,
 * and, when there are any, notes (warnings first) as chips underneath.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (!summary || (summary.stats.length === 0 && summary.notes.length === 0)) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <section
      className="space-y-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-card sm:px-5"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {summary.stats.length > 0 && (
          <dl className="flex divide-x divide-border">
            {summary.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col px-3 first:pl-0 last:pr-0 sm:px-5">
                <dt className="order-last text-xs whitespace-nowrap text-fg-muted">{stat.label}</dt>
                <dd className="font-semibold whitespace-nowrap text-fg">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {wins.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Destaca por">
            {wins.map((label) => (
              <li
                key={label}
                className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-on-accent ring-1 ring-accent/50 dark:bg-accent/15 dark:text-accent-hover dark:ring-0"
              >
                <i className="bi bi-star-fill text-[0.65rem] text-accent-hover" aria-hidden="true"></i>
                {label}
              </li>
            ))}
          </ul>
        )}
      </div>
      {summary.notes.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 border-t border-border pt-3">
          {summary.notes.map((note) => (
            <li
              key={note.text}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                note.warn ? "bg-warning/10 text-warning" : "bg-surface-alt text-fg-secondary",
              )}
            >
              <i className={cn("bi", note.icon)} aria-hidden="true"></i>
              {note.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

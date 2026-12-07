import { cn } from "@/lib/format";
import type { Highlight, OptionSummary } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: OptionSummary | null;
}

/**
 * Compact card above the calendar about the option on screen: its days, gaps
 * and hours as three small stats, what it wins among all the options as
 * pills, then notes (warnings first) as chips, all flowing from the left.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (!summary || (summary.stats.length === 0 && summary.notes.length === 0)) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <section
      className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-card"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      {summary.stats.length > 0 && (
        <dl className="flex divide-x divide-border">
          {summary.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col px-3 leading-tight first:pl-0 last:pr-0 sm:px-4">
              <dt className="order-last text-[0.7rem] whitespace-nowrap text-fg-muted">{stat.label}</dt>
              <dd className="text-sm font-semibold whitespace-nowrap text-fg">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {wins.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Destaca por">
          {wins.map((label) => (
            <li
              key={label}
              className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-on-accent ring-1 ring-accent/50 dark:bg-accent/15 dark:text-accent-hover dark:ring-0"
            >
              <i className="bi bi-star-fill text-[0.6rem] text-accent-hover" aria-hidden="true"></i>
              {label}
            </li>
          ))}
        </ul>
      )}
      {summary.notes.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {summary.notes.map((note) => (
            <li
              key={note.text}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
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

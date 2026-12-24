import { cn } from "@/lib/format";
import type { OptionSummary } from "@/lib/highlights";

/** What the calendar can't show and could spoil an enrollment (full sections, unknown times…), above it. */
export function OptionWarnings({ summary }: { summary: OptionSummary }) {
  if (summary.notes.length === 0) return null;
  return (
    <ul aria-label="Avisos de esta opción" className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-warning">
      {summary.notes.map((note) => (
        <li key={note.text} className="inline-flex items-start gap-1.5">
          <i className={cn("bi", note.icon)} aria-hidden="true"></i>
          {note.text}
        </li>
      ))}
    </ul>
  );
}

/** The week in numbers (days, gaps, hours), in even columns at the foot of the calendar. */
export function OptionStats({ optionIndex, summary }: { optionIndex: number; summary: OptionSummary }) {
  const { stats } = summary;
  if (stats.length === 0) return null;
  return (
    <ul
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
      className={cn(
        "grid gap-y-3 border-t border-border py-3 text-center sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:divide-x sm:divide-border",
        stats.length === 4 ? "grid-cols-2" : "grid-cols-3",
      )}
    >
      {stats.map((stat) => (
        <li key={stat.label} className="px-2">
          <span className="block text-sm leading-tight font-semibold">{stat.value}</span>{" "}
          <span className="mt-0.5 block text-xs text-fg-muted">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}

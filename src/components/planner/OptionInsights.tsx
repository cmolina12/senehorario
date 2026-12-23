import { cn } from "@/lib/format";
import type { OptionSummary, SummaryNote } from "@/lib/highlights";

function Notes({ notes, className }: { notes: SummaryNote[]; className?: string }) {
  return notes.map((note) => (
    <li key={note.text} className={cn("inline-flex items-start gap-1.5", className)}>
      <i className={cn("bi", note.icon)} aria-hidden="true"></i>
      {note.text}
    </li>
  ));
}

/** What the calendar can't show and could spoil an enrollment (full sections, unknown times…), above it. */
export function OptionWarnings({ summary }: { summary: OptionSummary }) {
  const warnings = summary.notes.filter((n) => n.warn);
  if (warnings.length === 0) return null;
  return (
    <ul aria-label="Avisos de esta opción" className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-warning">
      <Notes notes={warnings} />
    </ul>
  );
}

/** Days, gaps and hours of the option on screen, as the calendar's last line. */
export function OptionStats({ optionIndex, summary }: { optionIndex: number; summary: OptionSummary }) {
  const notes = summary.notes.filter((n) => !n.warn);
  if (summary.stats.length === 0 && notes.length === 0) return null;
  return (
    <ul
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
      className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border px-4 py-3 text-sm text-fg-secondary"
    >
      {summary.stats.map((stat) => (
        <li key={stat.label}>
          <span className="font-semibold text-fg">{stat.value}</span> {stat.label}
        </li>
      ))}
      <Notes notes={notes} />
    </ul>
  );
}

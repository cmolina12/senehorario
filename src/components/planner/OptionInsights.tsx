import { cn } from "@/lib/format";
import type { Highlight, OptionSummary } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: OptionSummary | null;
}

const listJoin = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");

/** A value over a small label, the one style every column of the card uses. */
function Column({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <p className="flex flex-col leading-tight">
      <span className="text-sm font-semibold whitespace-nowrap text-fg">{value}</span>
      <span className="mt-0.5 text-xs whitespace-nowrap text-fg-muted">{label}</span>
    </p>
  );
}

/**
 * Card above the calendar about the option on screen: days, gaps and hours,
 * then (beside them, or below on phones) what it wins among all the options,
 * each as a value over a small label. Notes (warnings first) go underneath as
 * small footnotes.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (!summary || (summary.stats.length === 0 && summary.notes.length === 0)) return null;
  const [firstWin, ...otherWins] = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <section
      className="rounded-2xl border border-border bg-surface px-4 py-3 shadow-card sm:px-5"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      <div className="flex flex-wrap gap-y-3">
        {summary.stats.length > 0 && (
          <div className="flex divide-x divide-border">
            {summary.stats.map((stat) => (
              <div key={stat.label} className="px-4 first:pl-0 last:pr-0 sm:px-5">
                <Column value={stat.value} label={stat.label} />
              </div>
            ))}
          </div>
        )}
        {firstWin && (
          <div className="w-full sm:ml-5 sm:w-auto sm:border-l sm:border-border sm:pl-5">
            <Column
              value={
                <>
                  <i className="bi bi-star-fill mr-1 text-[0.8em] text-accent-hover" aria-hidden="true"></i>
                  {firstWin}
                </>
              }
              label={otherWins.length > 0 ? `también ${listJoin(otherWins.map((w) => w.toLowerCase()))}` : "entre tus opciones"}
            />
          </div>
        )}
      </div>
      {summary.notes.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2.5 text-xs">
          {summary.notes.map((note) => (
            <li
              key={note.text}
              className={cn("inline-flex items-center gap-1.5", note.warn ? "font-medium text-warning" : "text-fg-secondary")}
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

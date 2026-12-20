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
function Column({ value, label, wrap = false }: { value: React.ReactNode; label: string; wrap?: boolean }) {
  return (
    <p className="flex flex-col leading-tight">
      <span className="text-sm font-semibold text-fg @min-[21rem]:whitespace-nowrap">{value}</span>
      <span className={cn("mt-0.5 text-xs text-fg-muted", !wrap && "@min-[21rem]:whitespace-nowrap")}>{label}</span>
    </p>
  );
}

/**
 * Card above the calendar about the option on screen: days, gaps and hours,
 * then (beside them, or below on phones) what it wins among all the options,
 * each as a value over a small label. Notes (warnings first) go underneath as
 * small footnotes.
 */
// The card lays itself out by its own width (a container query): next to the sidebar it can be
// narrow even on a wide screen.
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (!summary || (summary.stats.length === 0 && summary.notes.length === 0)) return null;
  const [firstWin, ...otherWins] = highlights.find((h) => h.index === optionIndex)?.labels ?? [];
  return (
    <section
      className="@container rounded-2xl border border-border bg-surface px-4 py-3 shadow-card sm:px-5"
      aria-label={`Resumen de la opción ${optionIndex + 1}`}
    >
      <div className="flex flex-wrap gap-y-3">
        {summary.stats.length > 0 && (
          <div className="flex max-w-full divide-x divide-border">
            {summary.stats.map((stat) => (
              <div key={stat.label} className="min-w-0 px-2 wrap-anywhere first:pl-0 last:pr-0 @min-[21rem]:px-4 @min-[32rem]:px-5">
                <Column value={stat.value} label={stat.label} />
              </div>
            ))}
          </div>
        )}
        {/* Beside the numbers only when the card is wide enough; otherwise on its own line, no divider. */}
        {firstWin && (
          <div className="w-full @3xl:ml-5 @3xl:w-auto @3xl:min-w-0 @3xl:flex-1 @3xl:border-l @3xl:border-border @3xl:pl-5">
            <Column
              value={
                <>
                  <i className="bi bi-star-fill mr-1 text-[0.8em] text-accent-hover" aria-hidden="true"></i>
                  {firstWin}
                </>
              }
              label={otherWins.length > 0 ? `también ${listJoin(otherWins.map((w) => w.toLowerCase()))}` : "entre tus opciones"}
              wrap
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

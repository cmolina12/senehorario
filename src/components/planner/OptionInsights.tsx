import type { Highlight } from "@/lib/highlights";

interface Props {
  highlights: Highlight[];
  optionIndex: number;
  summary: string[];
}

/**
 * Above the calendar: a few lines about the option on screen, and what it
 * wins among all the options ("menos días", "menos huecos"…), if anything.
 */
export function OptionInsights({ highlights, optionIndex, summary }: Props) {
  if (summary.length === 0) return null;
  const wins = highlights.find((h) => h.index === optionIndex)?.labels;
  return (
    <section className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm shadow-card" aria-label="Resumen de la opción">
      <p className="font-semibold">
        Opción {optionIndex + 1}
        {wins && <span className="font-normal text-fg-secondary"> · {wins.join(", ").toLowerCase()}</span>}
      </p>
      <ul className="mt-1 grid gap-x-6 gap-y-0.5 text-fg-secondary sm:grid-cols-2">
        {summary.map((line) => (
          <li key={line} className="flex gap-1.5">
            <i className="bi bi-dot -mx-1 text-fg-muted" aria-hidden="true"></i>
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}

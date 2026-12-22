import type { VisibleRange } from "@/lib/calendar-events";
import { cn } from "@/lib/format";
import type { WeekPick } from "@/lib/highlights";
import type { ScheduledSection } from "@/lib/types";
import { MiniWeek } from "./MiniWeek";

interface Props {
  picks: WeekPick[];
  schedules: ScheduledSection[][];
  optionIndex: number;
  onOptionChange: (index: number) => void;
  courseOrder: string[];
  range: VisibleRange;
}

/** The best weeks as small pictures; tapping one shows it in the calendar. */
export function WeekPicks({ picks, schedules, optionIndex, onOptionChange, courseOrder, range }: Props) {
  return (
    <ul
      aria-label="Las mejores semanas"
      className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0"
    >
      {picks.map(({ index, title, detail }) => (
        <li key={index} className="w-30 shrink-0 snap-start sm:w-auto">
          <button
            type="button"
            aria-pressed={index === optionIndex}
            onClick={() => onOptionChange(index)}
            className="group block w-full rounded-xl text-left"
          >
            <span
              className={cn(
                "block rounded-xl border bg-surface p-1 transition",
                index === optionIndex ? "border-accent ring-1 ring-accent" : "border-border group-hover:border-border-strong",
              )}
            >
              <MiniWeek schedule={schedules[index]} courseOrder={courseOrder} range={range} />
            </span>
            <span className="mt-1.5 block text-xs leading-snug font-bold">{title}</span>
            <span className="mt-0.5 block text-xs text-fg-secondary">{detail}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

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
      className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] lg:-mx-6 lg:scroll-px-6 lg:px-6"
    >
      {picks.map(({ index, title, detail }) => (
        <li key={index} className="flex shrink-0 snap-start">
          <button
            type="button"
            aria-pressed={index === optionIndex}
            onClick={() => onOptionChange(index)}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border bg-surface p-1.5 pr-2.5 text-left transition",
              index === optionIndex ? "border-accent ring-1 ring-accent" : "border-border hover:border-border-strong",
            )}
          >
            <span className="w-16 shrink-0">
              <MiniWeek schedule={schedules[index]} courseOrder={courseOrder} range={range} />
            </span>
            <span className="max-w-32 text-xs leading-snug">
              <span className="block font-bold">{title}</span>
              <span className="block text-fg-secondary">{detail}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

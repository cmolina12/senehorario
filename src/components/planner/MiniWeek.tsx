import { courseColor, type VisibleRange } from "@/lib/calendar-events";
import { WEEK_DAYS } from "@/lib/format";
import { sectionsConflict, meetingsOverlap, toMinutes } from "@/lib/scheduler";
import type { ScheduledSection } from "@/lib/types";

const DAY_WIDTH = 20;
const HEIGHT = 62;

/** A week as a small picture: one block per class, in the course's color. Decorative; label it nearby. */
export function MiniWeek({
  schedule,
  courseOrder,
  range,
}: {
  schedule: ScheduledSection[];
  courseOrder: string[];
  range: VisibleRange;
}) {
  // FullCalendar numbers days from Sunday; WEEK_DAYS starts on Monday.
  const days = WEEK_DAYS.filter((_, i) => !range.hiddenDays.includes((i + 1) % 7));
  const from = toMinutes(range.slotMinTime);
  const y = (minutes: number) => ((minutes - from) / (toMinutes(range.slotMaxTime) - from)) * HEIGHT;
  const width = days.length * DAY_WIDTH;
  const blocks = schedule.flatMap((section) => section.meetings.map((meeting) => ({ section, meeting })));

  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} className="block w-full rounded-md bg-surface-alt" aria-hidden="true">
      {days.slice(1).map((day, i) => (
        <line key={day} x1={(i + 1) * DAY_WIDTH} x2={(i + 1) * DAY_WIDTH} y1={0} y2={HEIGHT} className="stroke-border" strokeWidth={0.5} />
      ))}
      {blocks.map(({ section, meeting }) => {
        // 8A and 8B classes at the same hour share the day's width.
        const shares =
          (section.ptrm === "8A" || section.ptrm === "8B") &&
          blocks.some((b) => b.section !== section && meetingsOverlap(b.meeting, meeting) && !sectionsConflict(b.section, section));
        const left = days.indexOf(meeting.day) * DAY_WIDTH + 1;
        const top = y(toMinutes(meeting.start));
        return (
          <rect
            key={`${section.nrc}-${meeting.day}-${meeting.start}-${meeting.startDate}`}
            x={shares && section.ptrm === "8B" ? left + 9.25 : left}
            y={top}
            width={shares ? 8.75 : DAY_WIDTH - 2}
            height={Math.max(1, y(toMinutes(meeting.end)) - top - 0.5)}
            rx={1.4}
            fill={courseColor(courseOrder, section.courseCode)}
          />
        );
      })}
    </svg>
  );
}

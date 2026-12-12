"use client";

import { cn } from "@/lib/utils";
import type { CalendarDay } from "@/lib/utils";
import type { CalendarEvent } from "@/hooks/use-calendar";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function eventDotClass(event: CalendarEvent) {
  if (event.type === "deal") return "bg-brand-500";
  if (event.type === "note") return "bg-accent-teal";
  // task
  if (event.completed) return "bg-accent-success";
  if (event.overdue) return "bg-accent-danger";
  return "bg-accent-amber";
}

export function CalendarGrid({
  days,
  eventsByDate,
  selectedDateKey,
  onSelectDate,
}: {
  days: CalendarDay[];
  eventsByDate: Map<string, CalendarEvent[]>;
  selectedDateKey: string | null;
  onSelectDate: (dateKey: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-100 dark:border-ink-800">
      <div className="grid grid-cols-7 border-b border-ink-100 bg-ink-50/60 dark:border-ink-800 dark:bg-ink-800/40">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-400"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const events = eventsByDate.get(day.dateKey) ?? [];
          const visibleEvents = events.slice(0, 3);
          const overflowCount = events.length - visibleEvents.length;
          const selected = selectedDateKey === day.dateKey;

          return (
            <button
              key={day.dateKey}
              onClick={() => onSelectDate(day.dateKey)}
              className={cn(
                "flex min-h-[92px] flex-col items-start gap-1.5 border-b border-r border-ink-100 p-1.5 text-left transition-colors last:border-r-0 dark:border-ink-800",
                "hover:bg-ink-50/80 dark:hover:bg-ink-800/40",
                !day.inCurrentMonth && "bg-ink-50/40 dark:bg-ink-900/40",
                selected && "bg-brand-50/70 dark:bg-brand-900/20"
              )}
              aria-label={`${day.dateKey}${events.length > 0 ? `, ${events.length} events` : ""}`}
              aria-pressed={selected}
            >
              <span
                className={cn(
                  "figures flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                  day.isToday
                    ? "bg-brand-500 text-white"
                    : day.inCurrentMonth
                      ? "text-ink-700 dark:text-ink-200"
                      : "text-ink-300 dark:text-ink-600"
                )}
              >
                {day.date.getDate()}
              </span>

              <div className="flex w-full flex-1 flex-col gap-1">
                {visibleEvents.map((event) => (
                  <span
                    key={`${event.type}-${event.id}`}
                    className="flex items-center gap-1 truncate text-[10.5px] text-ink-500 dark:text-ink-400"
                  >
                    <span
                      className={cn("h-1.5 w-1.5 shrink-0 rounded-full", eventDotClass(event))}
                    />
                    <span className="truncate">{event.title}</span>
                  </span>
                ))}
                {overflowCount > 0 && (
                  <span className="text-[10.5px] font-medium text-ink-400">
                    +{overflowCount} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

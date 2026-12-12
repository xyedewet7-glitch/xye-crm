"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarGrid } from "@/components/calendar/calendar-grid";
import { DayEventsPanel } from "@/components/calendar/day-events-panel";
import { UpcomingDeadlines } from "@/components/calendar/upcoming-deadlines";
import { useCalendarEvents, useUpcomingDeadlines } from "@/hooks/use-calendar";
import { useCustomerOptions } from "@/hooks/use-customers";
import { getMonthGrid, formatMonthYear, toDateKey } from "@/lib/utils";
import type { CalendarEvent } from "@/hooks/use-calendar";

function LegendDot({ className }: { className: string }) {
  return <span className={`h-2 w-2 rounded-full ${className}`} />;
}

export function CalendarView() {
  const today = React.useMemo(() => new Date(), []);
  const [cursor, setCursor] = React.useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });
  const [selectedDateKey, setSelectedDateKey] = React.useState(toDateKey(today));

  const days = React.useMemo(
    () => getMonthGrid(cursor.year, cursor.month),
    [cursor]
  );

  const { data: events, isLoading: eventsLoading } = useCalendarEvents(cursor);
  const { data: upcomingTasks = [], isLoading: upcomingLoading } =
    useUpcomingDeadlines(8);
  const { data: customers = [] } = useCustomerOptions();
  const customersById = React.useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events ?? []) {
      const list = map.get(event.dateKey) ?? [];
      list.push(event);
      map.set(event.dateKey, list);
    }
    return map;
  }, [events]);

  const selectedDayLabel = React.useMemo(() => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(new Date(`${selectedDateKey}T00:00:00`));
  }, [selectedDateKey]);

  function goToMonth(delta: number) {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function goToToday() {
    setCursor({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedDateKey(toDateKey(today));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-ink-400">
            Task due dates and customer activity, at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <div className="flex items-center rounded-lg border border-ink-200 dark:border-ink-700">
            <button
              onClick={() => goToMonth(-1)}
              aria-label="Previous month"
              className="rounded-l-lg p-1.5 text-ink-500 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="figures min-w-[140px] px-2 text-center text-sm font-medium text-ink-800 dark:text-ink-100">
              {formatMonthYear(cursor.year, cursor.month)}
            </span>
            <button
              onClick={() => goToMonth(1)}
              aria-label="Next month"
              className="rounded-r-lg p-1.5 text-ink-500 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-400">
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-accent-amber" /> Task due
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-accent-danger" /> Overdue
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-accent-success" /> Completed
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-brand-500" /> Deal created
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-accent-teal" /> Note logged
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {eventsLoading ? (
            <Skeleton className="h-[560px] w-full" />
          ) : (
            <CalendarGrid
              days={days}
              eventsByDate={eventsByDate}
              selectedDateKey={selectedDateKey}
              onSelectDate={setSelectedDateKey}
            />
          )}
        </div>

        <div className="space-y-5">
          {eventsLoading ? (
            <Skeleton className="h-64" />
          ) : (
            <DayEventsPanel
              dateLabel={selectedDayLabel}
              events={eventsByDate.get(selectedDateKey) ?? []}
              customersById={customersById}
            />
          )}
          <UpcomingDeadlines
            tasks={upcomingTasks}
            customersById={customersById}
            isLoading={upcomingLoading}
          />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { toDateKey } from "@/lib/utils";
import type { DealStage } from "@/lib/types/database.types";

export type CalendarEventType = "task" | "deal" | "note";

export interface CalendarEvent {
  id: string;
  type: CalendarEventType;
  dateKey: string; // yyyy-mm-dd, local to the grid
  title: string;
  customerId: string | null;
  // Task-specific
  completed?: boolean;
  overdue?: boolean;
  // Deal-specific
  stage?: DealStage;
  value?: number;
}

export interface CalendarMonth {
  year: number;
  month: number; // 0-indexed, matches Date.getMonth()
}

function monthRange({ year, month }: CalendarMonth) {
  // Fetch a little padding on either side so the grid's leading/trailing
  // days (from adjacent months) still show their events.
  const start = new Date(year, month, -6);
  const end = new Date(year, month + 1, 6);
  return { startKey: toDateKey(start), endKey: toDateKey(end) };
}

async function fetchCalendarEvents(range: CalendarMonth): Promise<CalendarEvent[]> {
  const supabase = createClient();
  const { startKey, endKey } = monthRange(range);
  const startIso = `${startKey}T00:00:00.000Z`;
  const endIso = `${endKey}T23:59:59.999Z`;
  const todayKey = toDateKey(new Date());

  const [tasksRes, dealsRes, notesRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_date, customer_id, completed")
      .gte("due_date", startKey)
      .lte("due_date", endKey),
    supabase
      .from("deals")
      .select("id, title, created_at, customer_id, stage, value")
      .gte("created_at", startIso)
      .lte("created_at", endIso),
    supabase
      .from("notes")
      .select("id, content, created_at, customer_id")
      .gte("created_at", startIso)
      .lte("created_at", endIso),
  ]);

  if (tasksRes.error) throw tasksRes.error;
  if (dealsRes.error) throw dealsRes.error;
  if (notesRes.error) throw notesRes.error;

  const events: CalendarEvent[] = [];

  for (const task of tasksRes.data ?? []) {
    if (!task.due_date) continue;
    events.push({
      id: task.id,
      type: "task",
      dateKey: task.due_date,
      title: task.title,
      customerId: task.customer_id,
      completed: task.completed,
      overdue: !task.completed && task.due_date < todayKey,
    });
  }

  for (const deal of dealsRes.data ?? []) {
    events.push({
      id: deal.id,
      type: "deal",
      dateKey: toDateKey(new Date(deal.created_at)),
      title: deal.title,
      customerId: deal.customer_id,
      stage: deal.stage,
      value: deal.value,
    });
  }

  for (const note of notesRes.data ?? []) {
    const preview = note.content.trim().slice(0, 60);
    events.push({
      id: note.id,
      type: "note",
      dateKey: toDateKey(new Date(note.created_at)),
      title: preview || "Note",
      customerId: note.customer_id,
    });
  }

  return events;
}

export function useCalendarEvents(month: CalendarMonth) {
  return useQuery({
    queryKey: ["calendar", "events", month.year, month.month],
    queryFn: () => fetchCalendarEvents(month),
  });
}

/** Next 7 days of incomplete tasks with a due date, soonest first — a
 * compact agenda independent of which month the grid is currently on. */
export function useUpcomingDeadlines(limit = 8) {
  return useQuery({
    queryKey: ["calendar", "upcoming", limit],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, due_date, customer_id, completed")
        .eq("completed", false)
        .not("due_date", "is", null)
        .order("due_date", { ascending: true })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
  });
}

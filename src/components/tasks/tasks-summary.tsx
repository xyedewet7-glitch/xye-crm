import { ListTodo, CalendarClock, AlertTriangle } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatCardSkeleton } from "@/components/ui/skeleton";
import type { TaskSummary } from "@/hooks/use-tasks";

export function TasksSummary({
  summary,
  isLoading,
}: {
  summary: TaskSummary | undefined;
  isLoading: boolean;
}) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Pending tasks"
        value={summary.pending.toLocaleString()}
        icon={ListTodo}
        tone="brand"
      />
      <StatCard
        label="Due today"
        value={summary.dueToday.toLocaleString()}
        icon={CalendarClock}
        tone="amber"
      />
      <StatCard
        label="Overdue"
        value={summary.overdue.toLocaleString()}
        icon={AlertTriangle}
        tone={summary.overdue > 0 ? "amber" : "neutral"}
      />
    </div>
  );
}

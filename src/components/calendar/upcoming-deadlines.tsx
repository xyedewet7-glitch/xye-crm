import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskStatusBadge } from "@/components/tasks/task-status-badge";
import { formatDate } from "@/lib/utils";
import type { Task } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

export function UpcomingDeadlines({
  tasks,
  customersById,
  isLoading,
}: {
  tasks: Pick<Task, "id" | "title" | "due_date" | "customer_id" | "completed">[];
  customersById: Map<string, CustomerOption>;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming deadlines</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="Nothing due"
            description="Incomplete tasks with a due date will appear here."
          />
        ) : (
          <ul className="space-y-2.5">
            {tasks.map((task) => {
              const customer = task.customer_id
                ? customersById.get(task.customer_id)
                : undefined;
              const anchor = customer
                ? `/customers/${customer.id}#task-${task.id}`
                : null;

              const body = (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40 dark:border-ink-800 dark:hover:border-brand-800 dark:hover:bg-brand-900/10">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-800 dark:text-ink-100">
                      {task.title}
                    </p>
                    <p className="figures mt-0.5 text-xs text-ink-400">
                      {formatDate(task.due_date)}
                      {customer ? ` · ${customer.name}` : ""}
                    </p>
                  </div>
                  <TaskStatusBadge dueDate={task.due_date} completed={task.completed} />
                </div>
              );

              return (
                <li key={task.id}>{anchor ? <Link href={anchor}>{body}</Link> : body}</li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

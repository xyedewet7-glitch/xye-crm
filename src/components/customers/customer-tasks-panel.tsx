import { CheckSquare } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import type { Task } from "@/lib/types/database.types";

export function CustomerTasksPanel({ tasks }: { tasks: Task[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tasks ({tasks.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks yet"
            description="Follow-ups and reminders for this customer will appear here."
          />
        ) : (
          <ul className="space-y-2.5">
            {tasks.map((task) => {
              const overdue = isOverdue(task.due_date, task.completed);
              return (
                <li
                  key={task.id}
                  id={`task-${task.id}`}
                  className={cn(
                    "scroll-mt-24 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors",
                    overdue
                      ? "border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-900/10"
                      : "border-ink-100 dark:border-ink-800"
                  )}
                >
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium text-ink-800 dark:text-ink-100",
                        task.completed && "text-ink-400 line-through dark:text-ink-500"
                      )}
                    >
                      {task.title}
                    </p>
                    {task.due_date && (
                      <p
                        className={cn(
                          "figures mt-0.5 text-xs",
                          overdue ? "font-medium text-accent-danger" : "text-ink-400"
                        )}
                      >
                        Due {formatDate(task.due_date)}
                        {overdue && " · Overdue"}
                      </p>
                    )}
                  </div>
                  <Badge tone={task.completed ? "success" : overdue ? "danger" : "neutral"}>
                    {task.completed ? "Done" : overdue ? "Overdue" : "Pending"}
                  </Badge>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import { MoreHorizontal, CheckSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RowSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { TaskStatusBadge } from "@/components/tasks/task-status-badge";
import { useToggleTaskComplete } from "@/hooks/use-tasks";
import { cn, formatDate, getTaskUrgency } from "@/lib/utils";
import type { Task } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

interface TasksTableProps {
  tasks: Task[];
  customersById: Map<string, CustomerOption>;
  isLoading: boolean;
  isError: boolean;
  hasActiveFilters: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onAddTask: () => void;
}

export function TasksTable({
  tasks,
  customersById,
  isLoading,
  isError,
  hasActiveFilters,
  onEdit,
  onDelete,
  onAddTask,
}: TasksTableProps) {
  const toggleComplete = useToggleTaskComplete();

  if (isError) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={CheckSquare}
          title="Couldn't load tasks"
          description="Something went wrong fetching your tasks. Try refreshing the page."
        />
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        {Array.from({ length: 6 }).map((_, i) => (
          <RowSkeleton key={i} />
        ))}
      </Card>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={CheckSquare}
          title={hasActiveFilters ? "No matching tasks" : "No tasks yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search or filters."
              : "Add a task to keep track of your next follow-up."
          }
          action={!hasActiveFilters && <Button onClick={onAddTask}>Add task</Button>}
        />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse">
          <thead className="border-b border-ink-100 dark:border-ink-800">
            <tr>
              <th className="w-10 px-5 py-3" />
              <th className="px-2 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Title
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Customer
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Due Date
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Status
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Created
              </th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {tasks.map((task) => {
              const customer = customersById.get(task.customer_id ?? "");
              const urgency = getTaskUrgency(task.due_date, task.completed);
              const overdue = urgency === "overdue";

              return (
                <tr
                  key={task.id}
                  className={cn(
                    "group transition-colors hover:bg-ink-50/60 dark:hover:bg-ink-800/40",
                    overdue && "bg-red-50/40 dark:bg-red-900/10",
                    task.completed && "opacity-60"
                  )}
                >
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={(e) =>
                        toggleComplete.mutate({
                          id: task.id,
                          completed: e.target.checked,
                        })
                      }
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" complete`
                      }
                      className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-400/40 dark:border-ink-600"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={cn(
                        "text-sm font-medium text-ink-900 dark:text-white",
                        task.completed && "text-ink-400 line-through dark:text-ink-500"
                      )}
                    >
                      {task.title}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-ink-600 dark:text-ink-300">
                    {customer?.name ?? "—"}
                  </td>
                  <td
                    className={cn(
                      "figures px-5 py-3 text-sm",
                      overdue
                        ? "font-medium text-accent-danger"
                        : "text-ink-500 dark:text-ink-400"
                    )}
                  >
                    {formatDate(task.due_date)}
                  </td>
                  <td className="px-5 py-3">
                    <TaskStatusBadge dueDate={task.due_date} completed={task.completed} />
                  </td>
                  <td className="figures px-5 py-3 text-sm text-ink-500 dark:text-ink-400">
                    {formatDate(task.created_at)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="rounded-lg p-1.5 text-ink-400 opacity-0 transition-opacity hover:bg-ink-100 hover:text-ink-700 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-ink-700 dark:hover:text-white"
                          aria-label={`Actions for ${task.title}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem
                          onSelect={() =>
                            toggleComplete.mutate({
                              id: task.id,
                              completed: !task.completed,
                            })
                          }
                        >
                          Mark {task.completed ? "incomplete" : "complete"}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onEdit(task)}>
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem danger onSelect={() => onDelete(task)}>
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

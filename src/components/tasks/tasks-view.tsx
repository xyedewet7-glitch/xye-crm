"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useTasks,
  useTaskSummary,
  useDeleteTask,
  DEFAULT_TASKS_FILTERS,
  type TaskStatusFilter,
} from "@/hooks/use-tasks";
import { useCustomerOptions } from "@/hooks/use-customers";
import { TasksSummary } from "@/components/tasks/tasks-summary";
import { TasksToolbar } from "@/components/tasks/tasks-toolbar";
import { TasksTable } from "@/components/tasks/tasks-table";
import { Pagination } from "@/components/ui/pagination";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AIInsightPanel } from "@/components/ai/ai-insight-panel";
import type { Task } from "@/lib/types/database.types";

export function TasksView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = React.useState("");
  const search = useDebouncedValue(searchInput, 300);
  const [status, setStatus] = React.useState<TaskStatusFilter>(
    DEFAULT_TASKS_FILTERS.status
  );
  const [customerId, setCustomerId] = React.useState(
    DEFAULT_TASKS_FILTERS.customerId
  );
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = React.useState<Task | null>(null);

  React.useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingTask(null);
      setFormOpen(true);
      router.replace("/tasks");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    setPage(1);
  }, [search, status, customerId]);

  const { data: customers = [] } = useCustomerOptions();
  const customersById = React.useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const { data: summary, isLoading: summaryLoading } = useTaskSummary();

  const filters = React.useMemo(
    () => ({
      search,
      status,
      customerId,
      page,
      pageSize: DEFAULT_TASKS_FILTERS.pageSize,
    }),
    [search, status, customerId, page]
  );
  const { data, isLoading, isError } = useTasks(filters);
  const deleteTask = useDeleteTask();

  function handleAdd() {
    setEditingTask(null);
    setFormOpen(true);
  }

  function handleEdit(task: Task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingTask) return;
    await deleteTask.mutateAsync(deletingTask.id);
    setDeletingTask(null);
  }

  const hasActiveFilters =
    search.trim() !== "" || status !== "all" || customerId !== "all";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Tasks
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Follow-ups and reminders across your customers.
        </p>
      </div>

      <TasksSummary summary={summary} isLoading={summaryLoading} />

      <AIInsightPanel
        kind="deal_analysis"
        pageContext={{ scope: "tasks" }}
        prompt="Look at my tasks — what's overdue, what's due today, and what's pending. Recommend how I should prioritise my day, and flag anything that's slipping."
        title="AI priorities for today"
        emptyLabel="Get a prioritised plan based on what's overdue and due today."
        buttonLabel="Prioritise my day"
      />

      <TasksToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        status={status}
        onStatusChange={setStatus}
        customerId={customerId}
        onCustomerChange={setCustomerId}
        customers={customers}
        onAddTask={handleAdd}
      />

      <TasksTable
        tasks={data?.tasks ?? []}
        customersById={customersById}
        isLoading={isLoading}
        isError={isError}
        hasActiveFilters={hasActiveFilters}
        onEdit={handleEdit}
        onDelete={setDeletingTask}
        onAddTask={handleAdd}
      />

      {!isLoading && !isError && (data?.total ?? 0) > 0 && (
        <Pagination
          page={page}
          pageSize={DEFAULT_TASKS_FILTERS.pageSize}
          total={data?.total ?? 0}
          onPageChange={setPage}
        />
      )}

      <TaskFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editingTask}
      />

      <ConfirmDialog
        open={!!deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deletingTask?.title ?? "this task"}"?`}
        description="This will permanently delete the task. This can't be undone."
        loading={deleteTask.isPending}
      />
    </div>
  );
}

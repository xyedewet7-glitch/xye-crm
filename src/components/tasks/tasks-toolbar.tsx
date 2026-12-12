"use client";

import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import type { TaskStatusFilter } from "@/hooks/use-tasks";
import type { CustomerOption } from "@/hooks/use-customers";

const STATUS_LABEL: Record<TaskStatusFilter, string> = {
  all: "All tasks",
  pending: "Pending",
  completed: "Completed",
  overdue: "Overdue",
};

interface TasksToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: TaskStatusFilter;
  onStatusChange: (value: TaskStatusFilter) => void;
  customerId: string;
  onCustomerChange: (value: string) => void;
  customers: CustomerOption[];
  onAddTask: () => void;
}

export function TasksToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  customerId,
  onCustomerChange,
  customers,
  onAddTask,
}: TasksToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search tasks or customers…"
          className="pl-9"
          aria-label="Search tasks"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Select
          value={status}
          onChange={(e) => onStatusChange(e.target.value as TaskStatusFilter)}
          aria-label="Filter by status"
          className="w-auto"
        >
          {(Object.keys(STATUS_LABEL) as TaskStatusFilter[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </Select>

        <Select
          value={customerId}
          onChange={(e) => onCustomerChange(e.target.value)}
          aria-label="Filter by customer"
          className="w-auto max-w-[180px]"
        >
          <option value="all">All customers</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <Button onClick={onAddTask} size="md">
          <Plus className="h-4 w-4" />
          Add task
        </Button>
      </div>
    </div>
  );
}

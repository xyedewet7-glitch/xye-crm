"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, Select } from "@/components/ui/field";
import { taskFormSchema, type TaskFormInput } from "@/lib/validations/task";
import { useCreateTask, useUpdateTask } from "@/hooks/use-tasks";
import { useCustomerOptions } from "@/hooks/use-customers";
import type { Task } from "@/lib/types/database.types";

interface TaskFormDialogProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultCustomerId?: string;
}

export function TaskFormDialog({
  open,
  onClose,
  task,
  defaultCustomerId,
}: TaskFormDialogProps) {
  const isEditing = !!task;
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const { data: customers, isLoading: customersLoading } = useCustomerOptions();
  const pending = createTask.isPending || updateTask.isPending;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<TaskFormInput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      customer_id: defaultCustomerId ?? "",
      due_date: "",
      completed: false,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      title: task?.title ?? "",
      customer_id: task?.customer_id ?? defaultCustomerId ?? "",
      due_date: task?.due_date ?? "",
      completed: task?.completed ?? false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  const onSubmit = handleSubmit(async (values) => {
    if (isEditing && task) {
      await updateTask.mutateAsync({ id: task.id, values });
    } else {
      await createTask.mutateAsync(values);
    }
    onClose();
  });

  const noCustomers = !customersLoading && (customers?.length ?? 0) === 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit task" : "Add task"}
      description={
        isEditing ? "Update this task's details." : "Create a new follow-up or reminder."
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="Task title" htmlFor="title" error={errors.title?.message}>
          <Input
            id="title"
            placeholder="Follow up on proposal"
            error={!!errors.title}
            {...register("title")}
          />
        </FormField>

        <FormField
          label="Customer"
          htmlFor="customer_id"
          error={errors.customer_id?.message}
          hint={noCustomers ? "Add a customer first before creating a task." : undefined}
        >
          <Select
            id="customer_id"
            disabled={customersLoading || noCustomers}
            {...register("customer_id")}
          >
            <option value="">
              {customersLoading ? "Loading customers…" : "Select a customer"}
            </option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Due date"
          htmlFor="due_date"
          error={errors.due_date?.message}
          hint="Optional — leave blank for a task with no deadline."
        >
          <Input
            id="due_date"
            type="date"
            error={!!errors.due_date}
            {...register("due_date")}
          />
        </FormField>

        <Controller
          control={control}
          name="completed"
          render={({ field }) => (
            <label className="flex items-center gap-2.5 rounded-lg border border-ink-100 px-3.5 py-2.5 text-sm dark:border-ink-800">
              <input
                type="checkbox"
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-400/40 dark:border-ink-600"
              />
              <span className="font-medium text-ink-700 dark:text-ink-200">
                Mark as completed
              </span>
            </label>
          )}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} disabled={noCustomers}>
            {isEditing ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

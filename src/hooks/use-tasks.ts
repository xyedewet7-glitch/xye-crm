"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { todayDateString } from "@/lib/utils";
import type { Task } from "@/lib/types/database.types";
import type { TaskFormInput } from "@/lib/validations/task";

export type TaskStatusFilter = "all" | "completed" | "pending" | "overdue";

export interface TasksFilters {
  search: string;
  status: TaskStatusFilter;
  customerId: string; // "all" | a customer id
  page: number;
  pageSize: number;
}

export const DEFAULT_TASKS_FILTERS: TasksFilters = {
  search: "",
  status: "all",
  customerId: "all",
  page: 1,
  pageSize: 10,
};

/**
 * Same two-step approach used by Deals: tasks aren't guaranteed to have a
 * DB-level FK to customers, so "search by customer name" resolves matching
 * customer ids first, then ORs that into the tasks query.
 */
async function resolveMatchingCustomerIds(search: string): Promise<string[]> {
  const supabase = createClient();
  const term = search.trim().replace(/[%,]/g, "");
  if (!term) return [];
  const { data, error } = await supabase
    .from("customers")
    .select("id")
    .ilike("name", `%${term}%`);
  if (error) throw error;
  return (data ?? []).map((c) => c.id);
}

export interface TasksPage {
  tasks: Task[];
  total: number;
}

async function fetchTasks(filters: TasksFilters): Promise<TasksPage> {
  const supabase = createClient();
  const term = filters.search.trim().replace(/[%,]/g, "");

  let query = supabase.from("tasks").select("*", { count: "exact" });

  if (term) {
    const matchingCustomerIds = await resolveMatchingCustomerIds(term);
    const orParts = [`title.ilike.%${term}%`];
    if (matchingCustomerIds.length > 0) {
      orParts.push(`customer_id.in.(${matchingCustomerIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  if (filters.customerId !== "all") {
    query = query.eq("customer_id", filters.customerId);
  }

  const today = todayDateString();
  if (filters.status === "completed") {
    query = query.eq("completed", true);
  } else if (filters.status === "pending") {
    query = query.eq("completed", false);
  } else if (filters.status === "overdue") {
    query = query.eq("completed", false).lt("due_date", today);
  }

  query = query
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  const rangeFrom = (filters.page - 1) * filters.pageSize;
  const rangeTo = rangeFrom + filters.pageSize - 1;
  query = query.range(rangeFrom, rangeTo);

  const { data, error, count } = await query;
  if (error) throw error;
  return { tasks: data ?? [], total: count ?? 0 };
}

export function useTasks(filters: TasksFilters) {
  return useQuery({
    queryKey: ["tasks", "list", filters],
    queryFn: () => fetchTasks(filters),
    placeholderData: keepPreviousData,
  });
}

// ---------------------------------------------------------------------
// Summary counts — used by the Tasks page header and can be reused
// wherever a quick pulse of pending/due-today/overdue is needed.
// ---------------------------------------------------------------------
export interface TaskSummary {
  pending: number;
  dueToday: number;
  overdue: number;
}

async function fetchTaskSummary(): Promise<TaskSummary> {
  const supabase = createClient();
  const today = todayDateString();

  const [pendingRes, dueTodayRes, overdueRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false)
      .eq("due_date", today),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false)
      .lt("due_date", today),
  ]);

  return {
    pending: pendingRes.count ?? 0,
    dueToday: dueTodayRes.count ?? 0,
    overdue: overdueRes.count ?? 0,
  };
}

export function useTaskSummary() {
  return useQuery({
    queryKey: ["tasks", "summary"],
    queryFn: fetchTaskSummary,
  });
}

// ---------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------
function cleanPayload(values: TaskFormInput) {
  return {
    title: values.title.trim(),
    customer_id: values.customer_id,
    due_date: values.due_date || null,
    completed: values.completed,
  };
}

function invalidateTaskQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["tasks"] });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: TaskFormInput) => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const { data, error } = await supabase
        .from("tasks")
        .insert({ ...cleanPayload(values), user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    onSuccess: () => {
      invalidateTaskQueries(queryClient);
      toast.success("Task created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't create task");
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: TaskFormInput }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .update(cleanPayload(values))
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    onSuccess: () => {
      invalidateTaskQueries(queryClient);
      toast.success("Task updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't update task");
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidateTaskQueries(queryClient);
      toast.success("Task deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't delete task");
    },
  });
}

/**
 * Toggling completion is its own mutation (rather than routing through
 * useUpdateTask) so the row checkbox can flip instantly without opening the
 * edit dialog, with an optimistic update and rollback on failure.
 */
export function useToggleTaskComplete() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ completed })
        .eq("id", id);
      if (error) throw error;
      return { id, completed };
    },
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", "list"] });
      const previous = queryClient.getQueriesData<TasksPage>({
        queryKey: ["tasks", "list"],
      });

      queryClient.setQueriesData<TasksPage>(
        { queryKey: ["tasks", "list"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            tasks: old.tasks.map((t) => (t.id === id ? { ...t, completed } : t)),
          };
        }
      );

      return { previous };
    },
    onError: (error: Error, _vars, context) => {
      context?.previous.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      toast.error(error.message || "Couldn't update task");
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "summary"] });
      toast.success(result.completed ? "Task marked complete" : "Task marked incomplete");
    },
  });
}

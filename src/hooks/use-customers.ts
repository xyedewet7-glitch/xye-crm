"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Customer } from "@/lib/types/database.types";
import type { CustomerFormInput } from "@/lib/validations/customer";

export type CustomerSortField = "name" | "company" | "created_at";
export type SortDirection = "asc" | "desc";
export type DatePreset = "all" | "7d" | "30d" | "year" | "custom";

export interface CustomersFilters {
  search: string;
  status: string; // "all" | a status value
  datePreset: DatePreset;
  customFrom?: string; // yyyy-mm-dd, only used when datePreset === "custom"
  customTo?: string;
  sortBy: CustomerSortField;
  sortDir: SortDirection;
  page: number;
  pageSize: number;
}

export const DEFAULT_CUSTOMERS_FILTERS: CustomersFilters = {
  search: "",
  status: "all",
  datePreset: "all",
  sortBy: "created_at",
  sortDir: "desc",
  page: 1,
  pageSize: 10,
};

function resolveDateRange(filters: CustomersFilters) {
  const now = new Date();

  if (filters.datePreset === "custom") {
    return {
      from: filters.customFrom || undefined,
      to: filters.customTo || undefined,
    };
  }

  if (filters.datePreset === "7d") {
    const from = new Date(now);
    from.setDate(from.getDate() - 7);
    return { from: from.toISOString(), to: undefined };
  }

  if (filters.datePreset === "30d") {
    const from = new Date(now);
    from.setDate(from.getDate() - 30);
    return { from: from.toISOString(), to: undefined };
  }

  if (filters.datePreset === "year") {
    const from = new Date(now.getFullYear(), 0, 1);
    return { from: from.toISOString(), to: undefined };
  }

  return { from: undefined, to: undefined };
}

export interface CustomersPage {
  customers: Customer[];
  total: number;
}

async function fetchCustomers(filters: CustomersFilters): Promise<CustomersPage> {
  const supabase = createClient();
  let query = supabase.from("customers").select("*", { count: "exact" });

  const search = filters.search.trim();
  if (search) {
    const term = search.replace(/[%,]/g, "");
    query = query.or(
      `name.ilike.%${term}%,company.ilike.%${term}%,email.ilike.%${term}%`
    );
  }

  if (filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  const { from, to } = resolveDateRange(filters);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);

  query = query.order(filters.sortBy, {
    ascending: filters.sortDir === "asc",
    nullsFirst: false,
  });

  const rangeFrom = (filters.page - 1) * filters.pageSize;
  const rangeTo = rangeFrom + filters.pageSize - 1;
  query = query.range(rangeFrom, rangeTo);

  const { data, error, count } = await query;
  if (error) throw error;

  return { customers: data ?? [], total: count ?? 0 };
}

export function useCustomers(filters: CustomersFilters) {
  return useQuery({
    queryKey: ["customers", filters],
    queryFn: () => fetchCustomers(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: ["customers", "detail", id],
    enabled: !!id,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data as Customer;
    },
  });
}

function cleanPayload(values: CustomerFormInput) {
  return {
    name: values.name.trim(),
    company: values.company?.trim() || null,
    email: values.email?.trim() || null,
    phone: values.phone?.trim() || null,
    status: values.status,
    pipeline_stage: values.pipeline_stage,
    service_interest: values.service_interest,
    industry: values.industry?.trim().toLowerCase() || null,
  };
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: CustomerFormInput) => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const { data, error } = await supabase
        .from("customers")
        .insert({ ...cleanPayload(values), user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Customer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't create customer");
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: string;
      values: CustomerFormInput;
    }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("customers")
        .update(cleanPayload(values))
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Customer;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({
        queryKey: ["customers", "detail", data.id],
      });
      toast.success("Customer updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't update customer");
    },
  });
}

export interface CustomerOption {
  id: string;
  name: string;
}

/**
 * Lightweight list of {id, name} for every customer the user owns — used to
 * populate the customer picker on the deal form and the customer filter on
 * the deals page. Deliberately separate from useCustomers() (the paginated,
 * filtered list) since this always needs the *full* set.
 */
export function useCustomerOptions() {
  return useQuery({
    queryKey: ["customers", "options"],
    queryFn: async (): Promise<CustomerOption[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("customers")
        .select("id, name")
        .order("name", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("customers").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't delete customer");
    },
  });
}

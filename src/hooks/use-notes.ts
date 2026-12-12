"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Note } from "@/lib/types/database.types";
import type { NoteFormInput } from "@/lib/validations/note";

export type NoteDatePreset = "all" | "7d" | "30d" | "year" | "custom";

export interface NotesFilters {
  search: string;
  customerId: string; // "all" | a customer id
  datePreset: NoteDatePreset;
  customFrom?: string;
  customTo?: string;
  page: number;
  pageSize: number;
}

export const DEFAULT_NOTES_FILTERS: NotesFilters = {
  search: "",
  customerId: "all",
  datePreset: "all",
  page: 1,
  pageSize: 12,
};

function resolveDateRange(filters: NotesFilters) {
  const now = new Date();

  if (filters.datePreset === "custom") {
    return { from: filters.customFrom || undefined, to: filters.customTo || undefined };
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

/** Same two-step approach used by Deals/Tasks: no guaranteed FK to
 * customers, so "search by customer name" resolves matching ids first. */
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

export interface NotesPage {
  notes: Note[];
  total: number;
}

async function fetchNotes(filters: NotesFilters): Promise<NotesPage> {
  const supabase = createClient();
  const term = filters.search.trim().replace(/[%,]/g, "");

  let query = supabase.from("notes").select("*", { count: "exact" });

  if (term) {
    const matchingCustomerIds = await resolveMatchingCustomerIds(term);
    const orParts = [`content.ilike.%${term}%`];
    if (matchingCustomerIds.length > 0) {
      orParts.push(`customer_id.in.(${matchingCustomerIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  if (filters.customerId !== "all") {
    query = query.eq("customer_id", filters.customerId);
  }

  const { from, to } = resolveDateRange(filters);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);

  query = query.order("created_at", { ascending: false });

  const rangeFrom = (filters.page - 1) * filters.pageSize;
  const rangeTo = rangeFrom + filters.pageSize - 1;
  query = query.range(rangeFrom, rangeTo);

  const { data, error, count } = await query;
  if (error) throw error;
  return { notes: data ?? [], total: count ?? 0 };
}

export function useNotes(filters: NotesFilters) {
  return useQuery({
    queryKey: ["notes", "list", filters],
    queryFn: () => fetchNotes(filters),
    placeholderData: keepPreviousData,
  });
}

function cleanPayload(values: NoteFormInput) {
  return {
    customer_id: values.customer_id,
    content: values.content.trim(),
  };
}

function invalidateNoteQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["notes"] });
  // Notes appear on the customer detail page and dashboard too.
  queryClient.invalidateQueries({ queryKey: ["customers", "detail"] });
}

export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: NoteFormInput) => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const { data, error } = await supabase
        .from("notes")
        .insert({ ...cleanPayload(values), user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Note;
    },
    onSuccess: () => {
      invalidateNoteQueries(queryClient);
      toast.success("Note created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't create note");
    },
  });
}

export function useUpdateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: NoteFormInput }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notes")
        .update(cleanPayload(values))
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Note;
    },
    onSuccess: () => {
      invalidateNoteQueries(queryClient);
      toast.success("Note updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't update note");
    },
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("notes").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidateNoteQueries(queryClient);
      toast.success("Note deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't delete note");
    },
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ADDED_BY_HAND, blankToNull, toLines, type ClientLeadInput, type ClientPageInput } from "@/lib/client-leads";
import type { ClientLead, ClientLeadStatus, ClientPage } from "@/lib/types/database.types";

export type ClientPageWithCounts = ClientPage & { real: number; unchecked: number };

export function useClientPages() {
  return useQuery({
    queryKey: ["client-pages"],
    queryFn: async (): Promise<ClientPageWithCounts[]> => {
      const supabase = createClient();
      const { data: pages, error } = await supabase.from("client_pages").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      const count = async (pageId: string, status: ClientLeadStatus) => {
        const result = await supabase
          .from("client_leads")
          .select("id", { count: "exact", head: true })
          .eq("page_id", pageId)
          .eq("status", status);
        if (result.error) throw result.error;
        return result.count ?? 0;
      };
      return Promise.all(
        pages.map(async (page) => {
          const [real, unchecked] = await Promise.all([count(page.id, "real"), count(page.id, "new")]);
          return { ...page, real, unchecked };
        })
      );
    },
  });
}

export function useClientLeads(pageId: string) {
  return useQuery({
    queryKey: ["client-leads", pageId],
    queryFn: async (): Promise<ClientLead[]> => {
      const { data, error } = await createClient()
        .from("client_leads")
        .select("*")
        .eq("page_id", pageId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
}

/** Customers far enough along to need a page. The call list itself is far too long to pick from. */
export function usePageCustomers(enabled: boolean) {
  return useQuery({
    queryKey: ["client-page-customers"],
    enabled,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("customers")
        .select("id, name, company, phone, email, location")
        .in("pipeline_stage", ["interested", "meeting_booked", "proposal_sent", "negotiation", "won"])
        .order("name");
      if (error) throw error;
      return data;
    },
  });
}

function useSave<V>(save: (values: V) => Promise<{ error: { code?: string; message: string } | null }>, done: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: V) => {
      const { error } = await save(values);
      if (error) throw new Error(error.code === "23505" ? "That link is already used by another page. Change it a little." : error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-pages"] });
      queryClient.invalidateQueries({ queryKey: ["client-leads"] });
      toast.success(done);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't save. Please try again.");
    },
  });
}

export const useSaveClientPage = (id?: string) =>
  useSave(async (values: ClientPageInput) => {
    const row = { ...blankToNull(values), needs: toLines(values.needs) };
    const table = createClient().from("client_pages");
    return id ? table.update(row).eq("id", id) : table.insert(row);
  }, "Lead page saved");

export const useAddClientLead = (pageId: string) =>
  useSave(
    async (values: ClientLeadInput) =>
      createClient().from("client_leads").insert({ ...blankToNull(values), page_id: pageId, source: ADDED_BY_HAND }),
    "Inquiry added"
  );

export const useMarkClientLead = () =>
  useSave(
    async ({ id, status }: { id: string; status: ClientLeadStatus }) =>
      createClient().from("client_leads").update({ status }).eq("id", id),
    "Saved"
  );

export const useDeleteClientLead = () =>
  useSave(async (id: string) => createClient().from("client_leads").delete().eq("id", id), "Inquiry deleted");

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Call } from "@/lib/types/database.types";
import { toCallInsert, type CallFormInput } from "@/lib/validations/call";

export function useCustomerCalls(customerId: string) {
  return useQuery({
    queryKey: ["calls", customerId],
    queryFn: async (): Promise<Call[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("calls")
        .select("*")
        .eq("customer_id", customerId)
        .order("called_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Logs a call. The DB trigger creates the follow-up task and advances the pipeline. */
export function useLogCall() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ customerId, values }: { customerId: string; values: CallFormInput }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("calls")
        .insert(toCallInsert(customerId, values))
        .select()
        .single();
      if (error) throw error;
      return data as Call;
    },
    onSuccess: (call) => {
      queryClient.invalidateQueries({ queryKey: ["calls", call.customer_id] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(call.task_id ? "Call logged — follow-up task created" : "Call logged");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't log call");
    },
  });
}

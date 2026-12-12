import type { createClient } from "@/lib/supabase/server";
import type { Customer, Note, Task, Deal } from "@/lib/types/database.types";

type TypedSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface CustomerDetail {
  customer: Customer;
  notes: Note[];
  tasks: Task[];
  deals: Deal[];
}

/**
 * Fetches a single customer plus everything linked to them. RLS scopes all
 * four queries to the signed-in user, so a customer ID belonging to someone
 * else simply comes back as `null` rather than leaking data.
 */
export async function getCustomerDetail(
  supabase: TypedSupabaseClient,
  customerId: string
): Promise<CustomerDetail | null> {
  const { data: customer, error } = await supabase
    .from("customers")
    .select("*")
    .eq("id", customerId)
    .maybeSingle();

  if (error || !customer) return null;

  const [notesRes, tasksRes, dealsRes] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks")
      .select("*")
      .eq("customer_id", customerId)
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("deals")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    customer,
    notes: notesRes.data ?? [],
    tasks: tasksRes.data ?? [],
    deals: dealsRes.data ?? [],
  };
}

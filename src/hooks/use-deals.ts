"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Deal, DealStage } from "@/lib/types/database.types";
import type { DealFormInput } from "@/lib/validations/deal";
import { DEAL_STAGES } from "@/lib/validations/deal";

const BOARD_FETCH_LIMIT = 500;

// ---------------------------------------------------------------------
// Shared filter shape
// ---------------------------------------------------------------------
export interface DealsBaseFilters {
  search: string;
  customerId: string; // "all" | a customer id
}

export interface DealsListFilters extends DealsBaseFilters {
  stage: string; // "all" | a DealStage
  page: number;
  pageSize: number;
}

export const DEFAULT_DEALS_LIST_FILTERS: DealsListFilters = {
  search: "",
  customerId: "all",
  stage: "all",
  page: 1,
  pageSize: 10,
};

/**
 * Deals don't have a guaranteed FK relationship to customers set up at the
 * DB level, so "search by customer name" is done in two steps: find
 * matching customer ids first, then OR that into the deals query. This
 * works regardless of whether a foreign key constraint exists.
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

// ---------------------------------------------------------------------
// List view (paginated table)
// ---------------------------------------------------------------------
export interface DealsPage {
  deals: Deal[];
  total: number;
}

async function fetchDealsList(filters: DealsListFilters): Promise<DealsPage> {
  const supabase = createClient();
  const term = filters.search.trim().replace(/[%,]/g, "");

  let query = supabase.from("deals").select("*", { count: "exact" });

  if (term) {
    const matchingCustomerIds = await resolveMatchingCustomerIds(term);
    const orParts = [`title.ilike.%${term}%`];
    if (matchingCustomerIds.length > 0) {
      orParts.push(`customer_id.in.(${matchingCustomerIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  if (filters.stage !== "all") {
    query = query.eq("stage", filters.stage as DealStage);
  }
  if (filters.customerId !== "all") {
    query = query.eq("customer_id", filters.customerId);
  }

  query = query.order("created_at", { ascending: false });

  const rangeFrom = (filters.page - 1) * filters.pageSize;
  const rangeTo = rangeFrom + filters.pageSize - 1;
  query = query.range(rangeFrom, rangeTo);

  const { data, error, count } = await query;
  if (error) throw error;
  return { deals: data ?? [], total: count ?? 0 };
}

export function useDealsList(filters: DealsListFilters) {
  return useQuery({
    queryKey: ["deals", "list", filters],
    queryFn: () => fetchDealsList(filters),
    placeholderData: keepPreviousData,
  });
}

// ---------------------------------------------------------------------
// Board view (Kanban) — all deals grouped by stage
// ---------------------------------------------------------------------
export type DealsBoard = Record<DealStage, Deal[]>;

function emptyBoard(): DealsBoard {
  return {
    lead: [],
    contacted: [],
    proposal: [],
    negotiation: [],
    won: [],
    lost: [],
  };
}

async function fetchDealsBoard(filters: DealsBaseFilters): Promise<DealsBoard> {
  const supabase = createClient();
  const term = filters.search.trim().replace(/[%,]/g, "");

  let query = supabase
    .from("deals")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(BOARD_FETCH_LIMIT);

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

  const { data, error } = await query;
  if (error) throw error;

  const board = emptyBoard();
  for (const deal of data ?? []) {
    const key = (DEAL_STAGES as readonly string[]).includes(deal.stage)
      ? (deal.stage as DealStage)
      : "lead";
    board[key].push(deal);
  }
  return board;
}

export function useDealsBoard(filters: DealsBaseFilters) {
  return useQuery({
    queryKey: ["deals", "board", filters],
    queryFn: () => fetchDealsBoard(filters),
    placeholderData: keepPreviousData,
  });
}

// ---------------------------------------------------------------------
// Stats — always reflect the whole pipeline, independent of filters
// ---------------------------------------------------------------------
export interface DealStats {
  totalValue: number;
  wonRevenue: number;
  openDeals: number;
  avgDealSize: number;
}

async function fetchDealStats(): Promise<DealStats> {
  const supabase = createClient();
  const { data, error } = await supabase.from("deals").select("value, stage");
  if (error) throw error;

  const rows = data ?? [];
  const totalValue = rows.reduce((sum, d) => sum + (d.value ?? 0), 0);
  const wonRevenue = rows
    .filter((d) => d.stage === "won")
    .reduce((sum, d) => sum + (d.value ?? 0), 0);
  const openDeals = rows.filter(
    (d) => d.stage !== "won" && d.stage !== "lost"
  ).length;
  const avgDealSize = rows.length > 0 ? totalValue / rows.length : 0;

  return { totalValue, wonRevenue, openDeals, avgDealSize };
}

export function useDealStats() {
  return useQuery({
    queryKey: ["deals", "stats"],
    queryFn: fetchDealStats,
  });
}

// ---------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------
function cleanPayload(values: DealFormInput) {
  return {
    title: values.title.trim(),
    customer_id: values.customer_id,
    value: values.value,
    stage: values.stage,
    monthly_value: values.monthly_value,
    service: values.service || null,
  };
}

function invalidateDealQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["deals"] });
}

export function useCreateDeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: DealFormInput) => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const { data, error } = await supabase
        .from("deals")
        .insert({ ...cleanPayload(values), user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Deal;
    },
    onSuccess: () => {
      invalidateDealQueries(queryClient);
      toast.success("Deal created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't create deal");
    },
  });
}

export function useUpdateDeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: DealFormInput }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("deals")
        .update(cleanPayload(values))
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Deal;
    },
    onSuccess: () => {
      invalidateDealQueries(queryClient);
      toast.success("Deal updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't update deal");
    },
  });
}

export function useDeleteDeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("deals").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidateDealQueries(queryClient);
      toast.success("Deal deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn't delete deal");
    },
  });
}

/**
 * Drag-and-drop stage changes: updates the board cache immediately (so the
 * card doesn't snap back while the request is in flight), then persists to
 * Supabase. Rolls back to the previous board state on failure.
 */
export function useUpdateDealStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: DealStage }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("deals")
        .update({ stage })
        .eq("id", id);
      if (error) throw error;
      return { id, stage };
    },
    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey: ["deals", "board"] });
      const previousBoards = queryClient.getQueriesData<DealsBoard>({
        queryKey: ["deals", "board"],
      });

      queryClient.setQueriesData<DealsBoard>(
        { queryKey: ["deals", "board"] },
        (old) => {
          if (!old) return old;
          let movedDeal: Deal | undefined;
          const next = emptyBoard();
          for (const key of Object.keys(old) as DealStage[]) {
            next[key] = old[key].filter((d) => {
              if (d.id === id) {
                movedDeal = d;
                return false;
              }
              return true;
            });
          }
          if (movedDeal) {
            next[stage] = [{ ...movedDeal, stage }, ...next[stage]];
          }
          return next;
        }
      );

      return { previousBoards };
    },
    onError: (error: Error, _vars, context) => {
      context?.previousBoards.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      toast.error(error.message || "Couldn't move deal");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals", "list"] });
      queryClient.invalidateQueries({ queryKey: ["deals", "stats"] });
      toast.success("Deal moved");
    },
  });
}

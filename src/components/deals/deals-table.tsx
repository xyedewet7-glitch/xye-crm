"use client";

import { MoreHorizontal, KanbanSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RowSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { DealStageBadge } from "@/components/deals/deal-stage-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Deal } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

interface DealsTableProps {
  deals: Deal[];
  customersById: Map<string, CustomerOption>;
  isLoading: boolean;
  isError: boolean;
  hasActiveFilters: boolean;
  onEdit: (deal: Deal) => void;
  onDelete: (deal: Deal) => void;
  onAddDeal: () => void;
}

export function DealsTable({
  deals,
  customersById,
  isLoading,
  isError,
  hasActiveFilters,
  onEdit,
  onDelete,
  onAddDeal,
}: DealsTableProps) {
  if (isError) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={KanbanSquare}
          title="Couldn't load deals"
          description="Something went wrong fetching your deals. Try refreshing the page."
        />
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        {Array.from({ length: 6 }).map((_, i) => (
          <RowSkeleton key={i} />
        ))}
      </Card>
    );
  }

  if (deals.length === 0) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={KanbanSquare}
          title={hasActiveFilters ? "No matching deals" : "No deals yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search or filters."
              : "Add your first deal to start tracking your pipeline."
          }
          action={!hasActiveFilters && <Button onClick={onAddDeal}>Add deal</Button>}
        />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse">
          <thead className="border-b border-ink-100 dark:border-ink-800">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Title
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Customer
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Value
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Stage
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Created
              </th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {deals.map((deal) => {
              const customer = customersById.get(deal.customer_id ?? "");
              return (
                <tr
                  key={deal.id}
                  className="group transition-colors hover:bg-ink-50/60 dark:hover:bg-ink-800/40"
                >
                  <td className="px-5 py-3 text-sm font-medium text-ink-900 dark:text-white">
                    {deal.title}
                  </td>
                  <td className="px-5 py-3 text-sm text-ink-600 dark:text-ink-300">
                    {customer?.name ?? "—"}
                  </td>
                  <td className="figures px-5 py-3 text-sm font-medium text-ink-900 dark:text-white">
                    {formatCurrency(deal.value)}
                  </td>
                  <td className="px-5 py-3">
                    <DealStageBadge stage={deal.stage} />
                  </td>
                  <td className="figures px-5 py-3 text-sm text-ink-500 dark:text-ink-400">
                    {formatDate(deal.created_at)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="rounded-lg p-1.5 text-ink-400 opacity-0 transition-opacity hover:bg-ink-100 hover:text-ink-700 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-ink-700 dark:hover:text-white"
                          aria-label={`Actions for ${deal.title}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => onEdit(deal)}>
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem danger onSelect={() => onDelete(deal)}>
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useDealsList,
  useDealsBoard,
  useDealStats,
  useDeleteDeal,
  DEFAULT_DEALS_LIST_FILTERS,
} from "@/hooks/use-deals";
import { useCustomerOptions } from "@/hooks/use-customers";
import { DealsStats } from "@/components/deals/deals-stats";
import { DealsToolbar, type DealsViewMode } from "@/components/deals/deals-toolbar";
import { DealsKanban } from "@/components/deals/deals-kanban";
import { DealsTable } from "@/components/deals/deals-table";
import { Pagination } from "@/components/ui/pagination";
import { DealFormDialog } from "@/components/deals/deal-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AIInsightPanel } from "@/components/ai/ai-insight-panel";
import type { Deal, DealStage } from "@/lib/types/database.types";

export function DealsView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = React.useState<DealsViewMode>("board");
  const [searchInput, setSearchInput] = React.useState("");
  const search = useDebouncedValue(searchInput, 300);
  const [stage, setStage] = React.useState(DEFAULT_DEALS_LIST_FILTERS.stage);
  const [customerId, setCustomerId] = React.useState(
    DEFAULT_DEALS_LIST_FILTERS.customerId
  );
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingDeal, setEditingDeal] = React.useState<Deal | null>(null);
  const [defaultStage, setDefaultStage] = React.useState<DealStage>("lead");
  const [deletingDeal, setDeletingDeal] = React.useState<Deal | null>(null);

  React.useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingDeal(null);
      setDefaultStage("lead");
      setFormOpen(true);
      router.replace("/deals");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    setPage(1);
  }, [search, stage, customerId]);

  const { data: customers = [] } = useCustomerOptions();
  const customersById = React.useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const { data: stats, isLoading: statsLoading } = useDealStats();

  const listFilters = React.useMemo(
    () => ({
      search,
      stage,
      customerId,
      page,
      pageSize: DEFAULT_DEALS_LIST_FILTERS.pageSize,
    }),
    [search, stage, customerId, page]
  );
  const {
    data: listData,
    isLoading: listLoading,
    isError: listError,
  } = useDealsList(listFilters);

  const boardFilters = React.useMemo(
    () => ({ search, customerId }),
    [search, customerId]
  );
  const {
    data: board,
    isLoading: boardLoading,
    isError: boardError,
  } = useDealsBoard(boardFilters);

  const deleteDeal = useDeleteDeal();

  function handleAddDeal(stageForColumn: DealStage = "lead") {
    setEditingDeal(null);
    setDefaultStage(stageForColumn);
    setFormOpen(true);
  }

  function handleEditDeal(deal: Deal) {
    setEditingDeal(deal);
    setFormOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingDeal) return;
    await deleteDeal.mutateAsync(deletingDeal.id);
    setDeletingDeal(null);
  }

  const hasActiveFilters =
    search.trim() !== "" || stage !== "all" || customerId !== "all";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Deals
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Track every opportunity from first contact to close.
        </p>
      </div>

      <DealsStats stats={stats} isLoading={statsLoading} />

      <AIInsightPanel
        kind="deal_analysis"
        pageContext={{ scope: "deals" }}
        prompt="Analyse my pipeline: which deals are closest to closing, which are at risk or stalling, and what's the next best action for each. Be specific about deal names and values."
        title="AI pipeline analysis"
        emptyLabel="Find out which deals are close to closing and which are at risk."
        buttonLabel="Analyse pipeline"
      />

      <DealsToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        stage={stage}
        onStageChange={setStage}
        customerId={customerId}
        onCustomerChange={setCustomerId}
        customers={customers}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAddDeal={() => handleAddDeal("lead")}
      />

      {viewMode === "board" ? (
        boardError ? (
          <Card className="p-5 text-center text-sm text-ink-400">
            Couldn&apos;t load the pipeline. Try refreshing the page.
          </Card>
        ) : boardLoading || !board ? (
          <div className="flex gap-4 overflow-x-auto pb-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-96 w-72 shrink-0" />
            ))}
          </div>
        ) : (
          <DealsKanban
            board={board}
            customersById={customersById}
            onAddDeal={handleAddDeal}
            onEditDeal={handleEditDeal}
            onDeleteDeal={setDeletingDeal}
          />
        )
      ) : (
        <>
          <DealsTable
            deals={listData?.deals ?? []}
            customersById={customersById}
            isLoading={listLoading}
            isError={listError}
            hasActiveFilters={hasActiveFilters}
            onEdit={handleEditDeal}
            onDelete={setDeletingDeal}
            onAddDeal={() => handleAddDeal("lead")}
          />
          {!listLoading && !listError && (listData?.total ?? 0) > 0 && (
            <Pagination
              page={page}
              pageSize={DEFAULT_DEALS_LIST_FILTERS.pageSize}
              total={listData?.total ?? 0}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <DealFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        deal={editingDeal}
        defaultStage={defaultStage}
      />

      <ConfirmDialog
        open={!!deletingDeal}
        onClose={() => setDeletingDeal(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deletingDeal?.title ?? "this deal"}"?`}
        description="This will permanently delete the deal. This can't be undone."
        loading={deleteDeal.isPending}
      />
    </div>
  );
}

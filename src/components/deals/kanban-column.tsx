"use client";

import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { DealCard } from "@/components/deals/deal-card";
import { cn, formatCurrency } from "@/lib/utils";
import type { Deal, DealStage } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

const STAGE_LABEL: Record<DealStage, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

const STAGE_DOT: Record<DealStage, string> = {
  lead: "bg-stage-lead",
  contacted: "bg-stage-contacted",
  proposal: "bg-stage-proposal",
  negotiation: "bg-stage-negotiation",
  won: "bg-stage-won",
  lost: "bg-stage-lost",
};

interface KanbanColumnProps {
  stage: DealStage;
  deals: Deal[];
  customersById: Map<string, CustomerOption>;
  activeDealId: string | null;
  onAddDeal: (stage: DealStage) => void;
  onEditDeal: (deal: Deal) => void;
  onDeleteDeal: (deal: Deal) => void;
}

export function KanbanColumn({
  stage,
  deals,
  customersById,
  activeDealId,
  onAddDeal,
  onEditDeal,
  onDeleteDeal,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((sum, d) => sum + (d.value ?? 0), 0);

  return (
    <div className="flex w-72 shrink-0 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", STAGE_DOT[stage])} />
          <h3 className="text-sm font-semibold text-ink-800 dark:text-ink-100">
            {STAGE_LABEL[stage]}
          </h3>
          <span className="figures rounded-full bg-ink-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-500 dark:bg-ink-800 dark:text-ink-400">
            {deals.length}
          </span>
        </div>
        <button
          onClick={() => onAddDeal(stage)}
          className="rounded-md p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-800"
          aria-label={`Add deal to ${STAGE_LABEL[stage]}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="figures mb-2 px-1 text-xs text-ink-400">
        {formatCurrency(total)}
      </p>

      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[120px] flex-1 flex-col gap-2.5 rounded-xl border border-dashed border-transparent p-1.5 transition-colors",
          isOver && "border-brand-300 bg-brand-50/60 dark:border-brand-700 dark:bg-brand-900/10"
        )}
      >
        {deals.map((deal) => (
          <DealCard
            key={deal.id}
            deal={deal}
            customer={customersById.get(deal.customer_id ?? "")}
            onEdit={() => onEditDeal(deal)}
            onDelete={() => onDeleteDeal(deal)}
            dragging={activeDealId === deal.id}
          />
        ))}
        {deals.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-ink-200 py-8 text-center text-xs text-ink-300 dark:border-ink-700">
            Drop deals here
          </div>
        )}
      </div>
    </div>
  );
}

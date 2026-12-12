"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { KanbanColumn } from "@/components/deals/kanban-column";
import { DealCard } from "@/components/deals/deal-card";
import { DEAL_STAGES } from "@/lib/validations/deal";
import { useUpdateDealStage } from "@/hooks/use-deals";
import type { Deal, DealStage } from "@/lib/types/database.types";
import type { DealsBoard } from "@/hooks/use-deals";
import type { CustomerOption } from "@/hooks/use-customers";

interface DealsKanbanProps {
  board: DealsBoard;
  customersById: Map<string, CustomerOption>;
  onAddDeal: (stage: DealStage) => void;
  onEditDeal: (deal: Deal) => void;
  onDeleteDeal: (deal: Deal) => void;
}

export function DealsKanban({
  board,
  customersById,
  onAddDeal,
  onEditDeal,
  onDeleteDeal,
}: DealsKanbanProps) {
  const updateStage = useUpdateDealStage();
  const [activeDeal, setActiveDeal] = React.useState<Deal | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  function handleDragStart(event: DragStartEvent) {
    const deal = event.active.data.current?.deal as Deal | undefined;
    setActiveDeal(deal ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over) return;

    const deal = active.data.current?.deal as Deal | undefined;
    const targetStage = over.id as DealStage;
    if (!deal || deal.stage === targetStage) return;

    updateStage.mutate({ id: deal.id, stage: targetStage });
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDeal(null)}
    >
      <div className="flex gap-4 overflow-x-auto pb-3">
        {DEAL_STAGES.map((stage) => (
          <KanbanColumn
            key={stage}
            stage={stage}
            deals={board[stage]}
            customersById={customersById}
            activeDealId={activeDeal?.id ?? null}
            onAddDeal={onAddDeal}
            onEditDeal={onEditDeal}
            onDeleteDeal={onDeleteDeal}
          />
        ))}
      </div>

      <DragOverlay>
        {activeDeal ? (
          <div className="w-72 rotate-2">
            <DealCard
              deal={activeDeal}
              customer={customersById.get(activeDeal.customer_id ?? "")}
              onEdit={() => {}}
              onDelete={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn, formatCurrency, formatDate, getInitials } from "@/lib/utils";
import type { Deal } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

interface DealCardProps {
  deal: Deal;
  customer: CustomerOption | undefined;
  onEdit: () => void;
  onDelete: () => void;
  dragging?: boolean;
}

export function DealCard({ deal, customer, onEdit, onDelete, dragging }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: deal.id,
    data: { deal },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "group cursor-grab touch-none rounded-xl border border-ink-100 bg-white p-3.5 shadow-soft transition-shadow active:cursor-grabbing dark:border-ink-800 dark:bg-ink-800/60",
        (isDragging || dragging) && "opacity-50 shadow-popover"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug text-ink-900 dark:text-white">
          {deal.title}
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onPointerDown={(e) => e.stopPropagation()}
              className="shrink-0 rounded-md p-1 text-ink-300 opacity-0 transition-opacity hover:bg-ink-100 hover:text-ink-600 group-hover:opacity-100 dark:hover:bg-ink-700"
              aria-label={`Actions for ${deal.title}`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
            <DropdownMenuItem danger onSelect={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="figures mt-2 text-base font-semibold text-ink-900 dark:text-white">
        {formatCurrency(deal.value)}
      </p>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-1.5">
          {customer && (
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[9px] font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
              {getInitials(customer.name)}
            </div>
          )}
          <span className="truncate text-xs text-ink-500 dark:text-ink-400">
            {customer?.name ?? "No customer"}
          </span>
        </div>
        <span className="figures shrink-0 text-[11px] text-ink-300">
          {formatDate(deal.created_at)}
        </span>
      </div>
    </div>
  );
}

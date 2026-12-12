"use client";

import { Search, Plus, KanbanSquare, List } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEAL_STAGES } from "@/lib/validations/deal";
import type { CustomerOption } from "@/hooks/use-customers";

const STAGE_LABEL: Record<string, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export type DealsViewMode = "board" | "list";

interface DealsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  stage: string;
  onStageChange: (value: string) => void;
  customerId: string;
  onCustomerChange: (value: string) => void;
  customers: CustomerOption[];
  viewMode: DealsViewMode;
  onViewModeChange: (mode: DealsViewMode) => void;
  onAddDeal: () => void;
}

export function DealsToolbar({
  search,
  onSearchChange,
  stage,
  onStageChange,
  customerId,
  onCustomerChange,
  customers,
  viewMode,
  onViewModeChange,
  onAddDeal,
}: DealsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search deals or customers…"
          className="pl-9"
          aria-label="Search deals"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {viewMode === "list" && (
          <Select
            value={stage}
            onChange={(e) => onStageChange(e.target.value)}
            aria-label="Filter by stage"
            className="w-auto"
          >
            <option value="all">All stages</option>
            {DEAL_STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABEL[s]}
              </option>
            ))}
          </Select>
        )}

        <Select
          value={customerId}
          onChange={(e) => onCustomerChange(e.target.value)}
          aria-label="Filter by customer"
          className="w-auto max-w-[180px]"
        >
          <option value="all">All customers</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div className="flex items-center rounded-lg border border-ink-200 p-0.5 dark:border-ink-700">
          <button
            onClick={() => onViewModeChange("board")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "board"
                ? "bg-ink-900 text-white dark:bg-white dark:text-ink-900"
                : "text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
            )}
            aria-pressed={viewMode === "board"}
          >
            <KanbanSquare className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            onClick={() => onViewModeChange("list")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "list"
                ? "bg-ink-900 text-white dark:bg-white dark:text-ink-900"
                : "text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
            )}
            aria-pressed={viewMode === "list"}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>

        <Button onClick={onAddDeal} size="md">
          <Plus className="h-4 w-4" />
          Add deal
        </Button>
      </div>
    </div>
  );
}

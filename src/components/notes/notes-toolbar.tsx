"use client";

import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import type { NoteDatePreset } from "@/hooks/use-notes";
import type { CustomerOption } from "@/hooks/use-customers";

const DATE_PRESET_LABEL: Record<NoteDatePreset, string> = {
  all: "Any time",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  year: "This year",
  custom: "Custom range",
};

interface NotesToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  customerId: string;
  onCustomerChange: (value: string) => void;
  customers: CustomerOption[];
  datePreset: NoteDatePreset;
  onDatePresetChange: (value: NoteDatePreset) => void;
  customFrom?: string;
  customTo?: string;
  onCustomRangeChange: (from: string, to: string) => void;
  onAddNote: () => void;
}

export function NotesToolbar({
  search,
  onSearchChange,
  customerId,
  onCustomerChange,
  customers,
  datePreset,
  onDatePresetChange,
  customFrom,
  customTo,
  onCustomRangeChange,
  onAddNote,
}: NotesToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes or customers…"
            className="pl-9"
            aria-label="Search notes"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <Select
            value={datePreset}
            onChange={(e) => onDatePresetChange(e.target.value as NoteDatePreset)}
            aria-label="Filter by date created"
            className="w-auto"
          >
            {(Object.keys(DATE_PRESET_LABEL) as NoteDatePreset[]).map((preset) => (
              <option key={preset} value={preset}>
                {DATE_PRESET_LABEL[preset]}
              </option>
            ))}
          </Select>

          <Button onClick={onAddNote} size="md">
            <Plus className="h-4 w-4" />
            Add note
          </Button>
        </div>
      </div>

      {datePreset === "custom" && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-ink-100 bg-ink-50/50 p-3 dark:border-ink-800 dark:bg-ink-800/30">
          <label className="text-xs font-medium text-ink-500 dark:text-ink-300">
            From
            <Input
              type="date"
              value={customFrom ?? ""}
              onChange={(e) => onCustomRangeChange(e.target.value, customTo ?? "")}
              className="mt-1 w-auto"
            />
          </label>
          <label className="text-xs font-medium text-ink-500 dark:text-ink-300">
            To
            <Input
              type="date"
              value={customTo ?? ""}
              onChange={(e) => onCustomRangeChange(customFrom ?? "", e.target.value)}
              className="mt-1 w-auto"
            />
          </label>
        </div>
      )}
    </div>
  );
}

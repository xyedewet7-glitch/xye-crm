"use client";

import Link from "next/link";
import { ArrowUp, ArrowDown, ArrowUpDown, MoreHorizontal, Users } from "lucide-react";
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
import { CustomerStatusBadge } from "@/components/customers/customer-status-badge";
import { CallButton } from "@/components/sales/call-button";
import { stageLabel } from "@/lib/sales";
import { cn, formatDate, getInitials } from "@/lib/utils";
import type { Customer } from "@/lib/types/database.types";
import type {
  CustomerSortField,
  SortDirection,
} from "@/hooks/use-customers";

interface CustomersTableProps {
  customers: Customer[];
  isLoading: boolean;
  isError: boolean;
  sortBy: CustomerSortField;
  sortDir: SortDirection;
  onSort: (field: CustomerSortField) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
  hasActiveFilters: boolean;
  onAddCustomer: () => void;
}

function SortHeader({
  label,
  field,
  sortBy,
  sortDir,
  onSort,
  className,
}: {
  label: string;
  field: CustomerSortField;
  sortBy: CustomerSortField;
  sortDir: SortDirection;
  onSort: (field: CustomerSortField) => void;
  className?: string;
}) {
  const active = sortBy === field;
  const Icon = active ? (sortDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    <th className={cn("px-5 py-3 text-left", className)}>
      <button
        onClick={() => onSort(field)}
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide transition-colors",
          active
            ? "text-ink-900 dark:text-white"
            : "text-ink-400 hover:text-ink-600 dark:hover:text-ink-200"
        )}
      >
        {label}
        <Icon className="h-3 w-3" />
      </button>
    </th>
  );
}

export function CustomersTable({
  customers,
  isLoading,
  isError,
  sortBy,
  sortDir,
  onSort,
  onEdit,
  onDelete,
  hasActiveFilters,
  onAddCustomer,
}: CustomersTableProps) {
  if (isError) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={Users}
          title="Couldn't load customers"
          description="Something went wrong fetching your customers. Try refreshing the page."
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

  if (customers.length === 0) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={Users}
          title={hasActiveFilters ? "No matching customers" : "No customers yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search or filters."
              : "Add your first customer to start building your pipeline."
          }
          action={
            !hasActiveFilters && (
              <Button onClick={onAddCustomer}>Add customer</Button>
            )
          }
        />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse">
          <thead className="border-b border-ink-100 dark:border-ink-800">
            <tr>
              <SortHeader
                label="Name"
                field="name"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
              <SortHeader
                label="Company"
                field="company"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Email
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Phone
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                Status
              </th>
              <SortHeader
                label="Created"
                field="created_at"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {customers.map((customer) => (
              <tr
                key={customer.id}
                className="group transition-colors hover:bg-ink-50/60 dark:hover:bg-ink-800/40"
              >
                <td className="px-5 py-3">
                  <Link
                    href={`/customers/${customer.id}`}
                    className="flex items-center gap-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                      {getInitials(customer.name)}
                    </div>
                    <span className="text-sm font-medium text-ink-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300">
                      {customer.name}
                    </span>
                  </Link>
                </td>
                <td className="px-5 py-3 text-sm text-ink-600 dark:text-ink-300">
                  {customer.company || "—"}
                </td>
                <td className="px-5 py-3 text-sm text-ink-600 dark:text-ink-300">
                  {customer.email || "—"}
                </td>
                <td className="px-5 py-3 text-sm text-ink-600 dark:text-ink-300">
                  <div className="flex items-center gap-1">
                    <CallButton
                      variant="icon"
                      customerId={customer.id}
                      customerName={customer.name}
                      phone={customer.phone}
                      doNotCall={customer.pipeline_stage === "do_not_call"}
                    />
                    <span>{customer.phone || "—"}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <CustomerStatusBadge status={customer.status} />
                  <p className="mt-1 text-xs text-ink-400">{stageLabel(customer.pipeline_stage)}</p>
                </td>
                <td className="figures px-5 py-3 text-sm text-ink-500 dark:text-ink-400">
                  {formatDate(customer.created_at)}
                </td>
                <td className="px-3 py-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="rounded-lg p-1.5 text-ink-400 opacity-0 transition-opacity hover:bg-ink-100 hover:text-ink-700 group-hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-ink-700 dark:hover:text-white"
                        aria-label={`Actions for ${customer.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem asChild>
                        <Link href={`/customers/${customer.id}`}>
                          View profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onEdit(customer)}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        danger
                        onSelect={() => onDelete(customer)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

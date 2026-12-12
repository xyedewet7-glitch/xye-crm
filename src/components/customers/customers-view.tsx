"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useCustomers,
  DEFAULT_CUSTOMERS_FILTERS,
  type CustomerSortField,
  type DatePreset,
} from "@/hooks/use-customers";
import { useDeleteCustomer } from "@/hooks/use-customers";
import { CustomersToolbar } from "@/components/customers/customers-toolbar";
import { CustomersTable } from "@/components/customers/customers-table";
import { Pagination } from "@/components/ui/pagination";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Customer } from "@/lib/types/database.types";

export function CustomersView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = React.useState("");
  const search = useDebouncedValue(searchInput, 300);

  const [status, setStatus] = React.useState(DEFAULT_CUSTOMERS_FILTERS.status);
  const [datePreset, setDatePreset] = React.useState<DatePreset>(
    DEFAULT_CUSTOMERS_FILTERS.datePreset
  );
  const [customFrom, setCustomFrom] = React.useState<string>("");
  const [customTo, setCustomTo] = React.useState<string>("");
  const [sortBy, setSortBy] = React.useState<CustomerSortField>(
    DEFAULT_CUSTOMERS_FILTERS.sortBy
  );
  const [sortDir, setSortDir] = React.useState(DEFAULT_CUSTOMERS_FILTERS.sortDir);
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<Customer | null>(
    null
  );
  const [deletingCustomer, setDeletingCustomer] = React.useState<Customer | null>(
    null
  );

  // Support the dashboard's "Add customer" quick action, which links here
  // with ?new=1 to auto-open the create dialog.
  React.useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingCustomer(null);
      setFormOpen(true);
      router.replace("/customers");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset to page 1 whenever a filter changes, so the user isn't stranded
  // on a now-empty page.
  React.useEffect(() => {
    setPage(1);
  }, [search, status, datePreset, customFrom, customTo]);

  const filters = React.useMemo(
    () => ({
      search,
      status,
      datePreset,
      customFrom: customFrom || undefined,
      customTo: customTo || undefined,
      sortBy,
      sortDir,
      page,
      pageSize: DEFAULT_CUSTOMERS_FILTERS.pageSize,
    }),
    [search, status, datePreset, customFrom, customTo, sortBy, sortDir, page]
  );

  const { data, isLoading, isError } = useCustomers(filters);
  const deleteCustomer = useDeleteCustomer();

  function handleSort(field: CustomerSortField) {
    if (field === sortBy) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  }

  function handleAdd() {
    setEditingCustomer(null);
    setFormOpen(true);
  }

  function handleEdit(customer: Customer) {
    setEditingCustomer(customer);
    setFormOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingCustomer) return;
    await deleteCustomer.mutateAsync(deletingCustomer.id);
    setDeletingCustomer(null);
  }

  const hasActiveFilters =
    search.trim() !== "" || status !== "all" || datePreset !== "all";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Customers
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Every contact in your pipeline, in one place.
        </p>
      </div>

      <CustomersToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        status={status}
        onStatusChange={setStatus}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        customFrom={customFrom}
        customTo={customTo}
        onCustomRangeChange={(from, to) => {
          setCustomFrom(from);
          setCustomTo(to);
        }}
        onAddCustomer={handleAdd}
      />

      <CustomersTable
        customers={data?.customers ?? []}
        isLoading={isLoading}
        isError={isError}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onEdit={handleEdit}
        onDelete={setDeletingCustomer}
        hasActiveFilters={hasActiveFilters}
        onAddCustomer={handleAdd}
      />

      {!isLoading && !isError && (data?.total ?? 0) > 0 && (
        <Pagination
          page={page}
          pageSize={DEFAULT_CUSTOMERS_FILTERS.pageSize}
          total={data?.total ?? 0}
          onPageChange={setPage}
        />
      )}

      <CustomerFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        customer={editingCustomer}
      />

      <ConfirmDialog
        open={!!deletingCustomer}
        onClose={() => setDeletingCustomer(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deletingCustomer?.name ?? "this customer"}?`}
        description="This will permanently delete the customer. Their notes, tasks, and deals will remain but will no longer be linked to a customer record."
        loading={deleteCustomer.isPending}
      />
    </div>
  );
}

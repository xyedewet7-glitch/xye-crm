"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useDeleteCustomer } from "@/hooks/use-customers";
import type { Customer } from "@/lib/types/database.types";

export function CustomerDetailActions({ customer }: { customer: Customer }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const deleteCustomer = useDeleteCustomer();

  async function handleDelete() {
    await deleteCustomer.mutateAsync(customer.id);
    router.push("/customers");
  }

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
        <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </div>

      <CustomerFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        customer={customer}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={`Delete ${customer.name}?`}
        description="This will permanently delete the customer. Their notes, tasks, and deals will remain but will no longer be linked to a customer record."
        loading={deleteCustomer.isPending}
      />
    </>
  );
}

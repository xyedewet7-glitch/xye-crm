"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, Select } from "@/components/ui/field";
import {
  customerFormSchema,
  CUSTOMER_STATUSES,
  type CustomerFormInput,
} from "@/lib/validations/customer";
import {
  useCreateCustomer,
  useUpdateCustomer,
} from "@/hooks/use-customers";
import type { Customer } from "@/lib/types/database.types";

const STATUS_LABEL: Record<string, string> = {
  lead: "Lead",
  active: "Active",
  inactive: "Inactive",
};

interface CustomerFormDialogProps {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved?: (customer: Customer) => void;
}

export function CustomerFormDialog({
  open,
  onClose,
  customer,
  onSaved,
}: CustomerFormDialogProps) {
  const isEditing = !!customer;
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const pending = createCustomer.isPending || updateCustomer.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormInput>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      status: "lead",
    },
  });

  // Reset the form whenever the dialog opens (new customer vs. editing an
  // existing one), rather than on every `customer` prop change.
  React.useEffect(() => {
    if (!open) return;
    reset({
      name: customer?.name ?? "",
      company: customer?.company ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? "",
      status: customer?.status ?? "lead",
    });
  }, [open, customer, reset]);

  const onSubmit = handleSubmit(async (values) => {
    if (isEditing && customer) {
      const result = await updateCustomer.mutateAsync({
        id: customer.id,
        values,
      });
      onSaved?.(result);
    } else {
      const result = await createCustomer.mutateAsync(values);
      onSaved?.(result);
    }
    onClose();
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit customer" : "Add customer"}
      description={
        isEditing
          ? "Update this customer's details."
          : "Create a new customer record."
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="Full name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            placeholder="Jane Cooper"
            error={!!errors.name}
            {...register("name")}
          />
        </FormField>

        <FormField
          label="Company"
          htmlFor="company"
          error={errors.company?.message}
        >
          <Input
            id="company"
            placeholder="Acme Inc."
            error={!!errors.company}
            {...register("company")}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              placeholder="jane@acme.com"
              error={!!errors.email}
              {...register("email")}
            />
          </FormField>

          <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input
              id="phone"
              type="tel"
              placeholder="(555) 123-4567"
              error={!!errors.phone}
              {...register("phone")}
            />
          </FormField>
        </div>

        <FormField label="Status" htmlFor="status" error={errors.status?.message}>
          <Select id="status" {...register("status")}>
            {CUSTOMER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {isEditing ? "Save changes" : "Create customer"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

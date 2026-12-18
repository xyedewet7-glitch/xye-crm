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
import {
  INDUSTRY_SUGGESTIONS,
  PIPELINE_STAGES,
  PIPELINE_STAGE_LABEL,
  SERVICES,
  SERVICE_LABEL,
} from "@/lib/sales";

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
      pipeline_stage: "new",
      service_interest: [],
      industry: "",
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
      pipeline_stage: customer?.pipeline_stage ?? "new",
      service_interest: customer?.service_interest ?? [],
      industry: customer?.industry ?? "",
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Pipeline stage"
            htmlFor="pipeline_stage"
            error={errors.pipeline_stage?.message}
          >
            <Select id="pipeline_stage" {...register("pipeline_stage")}>
              {PIPELINE_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {PIPELINE_STAGE_LABEL[stage]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Industry" htmlFor="industry" error={errors.industry?.message}>
            <Input
              id="industry"
              list="industry-options"
              placeholder="roofing"
              error={!!errors.industry}
              {...register("industry")}
            />
            <datalist id="industry-options">
              {INDUSTRY_SUGGESTIONS.map((i) => (
                <option key={i} value={i} />
              ))}
            </datalist>
          </FormField>
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-ink-700 dark:text-ink-200">
            Interested in
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {SERVICES.map((service) => (
              <label
                key={service}
                className="flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300"
              >
                <input
                  type="checkbox"
                  value={service}
                  className="h-4 w-4 rounded border-ink-300 accent-brand-500"
                  {...register("service_interest")}
                />
                {SERVICE_LABEL[service]}
              </label>
            ))}
          </div>
        </fieldset>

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

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, Select } from "@/components/ui/field";
import {
  dealFormSchema,
  DEAL_STAGES,
  type DealFormInput,
} from "@/lib/validations/deal";
import { useCreateDeal, useUpdateDeal } from "@/hooks/use-deals";
import { useCustomerOptions } from "@/hooks/use-customers";
import type { Deal, DealStage } from "@/lib/types/database.types";
import { SERVICES, SERVICE_LABEL } from "@/lib/sales";

const STAGE_LABEL: Record<DealStage, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

interface DealFormDialogProps {
  open: boolean;
  onClose: () => void;
  deal?: Deal | null;
  /** Pre-select a stage — used when adding a deal from a specific Kanban column. */
  defaultStage?: DealStage;
  /** Pre-select a customer — used when adding a deal from a customer's profile. */
  defaultCustomerId?: string;
}

export function DealFormDialog({
  open,
  onClose,
  deal,
  defaultStage = "lead",
  defaultCustomerId,
}: DealFormDialogProps) {
  const isEditing = !!deal;
  const createDeal = useCreateDeal();
  const updateDeal = useUpdateDeal();
  const { data: customers, isLoading: customersLoading } = useCustomerOptions();
  const pending = createDeal.isPending || updateDeal.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DealFormInput>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      title: "",
      customer_id: defaultCustomerId ?? "",
      value: 0,
      stage: defaultStage,
      monthly_value: 0,
      service: "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      title: deal?.title ?? "",
      customer_id: deal?.customer_id ?? defaultCustomerId ?? "",
      value: deal?.value ?? 0,
      stage: deal?.stage ?? defaultStage,
      monthly_value: deal?.monthly_value ?? 0,
      service: deal?.service ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deal]);

  const onSubmit = handleSubmit(async (values) => {
    if (isEditing && deal) {
      await updateDeal.mutateAsync({ id: deal.id, values });
    } else {
      await createDeal.mutateAsync(values);
    }
    onClose();
  });

  const noCustomers = !customersLoading && (customers?.length ?? 0) === 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit deal" : "Add deal"}
      description={
        isEditing
          ? "Update this deal's details."
          : "Create a new deal linked to an existing customer."
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="Deal title" htmlFor="title" error={errors.title?.message}>
          <Input
            id="title"
            placeholder="Acme Inc. — Annual contract"
            error={!!errors.title}
            {...register("title")}
          />
        </FormField>

        <FormField
          label="Customer"
          htmlFor="customer_id"
          error={errors.customer_id?.message}
          hint={noCustomers ? "Add a customer first before creating a deal." : undefined}
        >
          <Select
            id="customer_id"
            disabled={customersLoading || noCustomers}
            {...register("customer_id")}
          >
            <option value="">
              {customersLoading ? "Loading customers…" : "Select a customer"}
            </option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Deal value" htmlFor="value" error={errors.value?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-400">
                $
              </span>
              <Input
                id="value"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                className="pl-6"
                error={!!errors.value}
                {...register("value")}
              />
            </div>
          </FormField>

          <FormField label="Stage" htmlFor="stage" error={errors.stage?.message}>
            <Select id="stage" {...register("stage")}>
              {DEAL_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_LABEL[stage]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Monthly recurring (€/mo)"
            htmlFor="monthly_value"
            error={errors.monthly_value?.message}
            hint="Counts towards MRR once won"
          >
            <Input
              id="monthly_value"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              error={!!errors.monthly_value}
              {...register("monthly_value")}
            />
          </FormField>

          <FormField label="Service" htmlFor="service" error={errors.service?.message}>
            <Select id="service" {...register("service")}>
              <option value="">Select a service</option>
              {SERVICES.map((s) => (
                <option key={s} value={s}>
                  {SERVICE_LABEL[s]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} disabled={noCustomers}>
            {isEditing ? "Save changes" : "Create deal"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

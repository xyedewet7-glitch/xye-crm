"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormField, Select, Textarea } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePageCustomers, useSaveClientPage } from "@/hooks/use-client-leads";
import { clientPageSchema, DEFAULT_NEEDS, slugify, type ClientPageInput } from "@/lib/client-leads";
import type { ClientPage } from "@/lib/types/database.types";

const defaults = (page: ClientPage | null): ClientPageInput => ({
  customer_id: page?.customer_id ?? "",
  business_name: page?.business_name ?? "",
  slug: page?.slug ?? "",
  headline: page?.headline ?? "Get a free septic quote",
  intro: page?.intro ?? "",
  phone: page?.phone ?? "",
  area: page?.area ?? "",
  needs: (page?.needs ?? DEFAULT_NEEDS).join("\n"),
  alert_email: page?.alert_email ?? "",
  goal: page?.goal ?? 5,
  active: page?.active ?? true,
});

export function ClientPageDialog({ open, page, onClose }: { open: boolean; page: ClientPage | null; onClose: () => void }) {
  const save = useSaveClientPage(page?.id);
  const customers = usePageCustomers(open);
  const {
    register, handleSubmit, reset, setValue, getFieldState, formState,
  } = useForm<ClientPageInput>({
    resolver: zodResolver(clientPageSchema),
    defaultValues: defaults(page),
  });
  const { errors } = formState;

  React.useEffect(() => {
    if (open) reset(defaults(page));
  }, [open, page, reset]);

  /** The link follows the name on a new page, until someone types their own. */
  function suggestSlug(name: string) {
    if (!page && !getFieldState("slug", formState).isDirty) setValue("slug", slugify(name));
  }

  function fillFrom(customerId: string) {
    const customer = customers.data?.find((c) => c.id === customerId);
    if (!customer || page) return;
    const name = customer.company || customer.name;
    setValue("business_name", name);
    setValue("phone", customer.phone ?? "");
    setValue("area", customer.location ?? "");
    setValue("alert_email", customer.email ?? "");
    suggestSlug(name);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={page ? "Edit lead page" : "New lead page"}
      description={page ? undefined : "It goes live as soon as you save it."}
    >
      <form onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))} className="space-y-4" noValidate>
        <FormField label="Client" htmlFor="customer_id" hint="Lists companies marked interested or further along.">
          <Select id="customer_id" {...register("customer_id", { onChange: (e) => fillFrom(e.target.value) })}>
            <option value="">Not linked</option>
            {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.company || c.name}</option>)}
          </Select>
        </FormField>
        <FormField label="Business name" htmlFor="business_name" error={errors.business_name?.message}>
          <Input id="business_name" error={!!errors.business_name} {...register("business_name", { onChange: (e) => suggestSlug(e.target.value) })} />
        </FormField>
        <FormField
          label="Link"
          htmlFor="slug"
          error={errors.slug?.message}
          hint={page ? "Changing this breaks any ad that uses the old link." : "northdesk.space/c/ and then this"}
        >
          <Input id="slug" error={!!errors.slug} {...register("slug")} />
        </FormField>
        <FormField label="Headline" htmlFor="headline" error={errors.headline?.message}>
          <Input id="headline" error={!!errors.headline} {...register("headline")} />
        </FormField>
        <FormField label="Short text under it" htmlFor="intro" error={errors.intro?.message} hint="Only things that are true of this client.">
          <Textarea id="intro" rows={2} error={!!errors.intro} {...register("intro")} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Their phone" htmlFor="phone" error={errors.phone?.message}>
            <Input id="phone" type="tel" {...register("phone")} />
          </FormField>
          <FormField label="Area they cover" htmlFor="area" error={errors.area?.message}>
            <Input id="area" placeholder="Wake, Durham and Orange counties" {...register("area")} />
          </FormField>
        </div>
        <FormField label="What people can ask for" htmlFor="needs" error={errors.needs?.message} hint="One on each line.">
          <Textarea id="needs" rows={4} error={!!errors.needs} {...register("needs")} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Client's email"
            htmlFor="alert_email"
            error={errors.alert_email?.message}
            hint="They get every inquiry too. Leave empty to send them only to you."
          >
            <Input id="alert_email" type="email" error={!!errors.alert_email} {...register("alert_email")} />
          </FormField>
          <FormField label="Real inquiries promised" htmlFor="goal" error={errors.goal?.message}>
            <Input id="goal" type="number" min={1} error={!!errors.goal} {...register("goal", { valueAsNumber: true })} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300">
          <input type="checkbox" className="h-4 w-4 rounded border-ink-300 accent-brand-500" {...register("active")} />
          Page and report are switched on
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save page</Button>
        </div>
      </form>
    </Dialog>
  );
}

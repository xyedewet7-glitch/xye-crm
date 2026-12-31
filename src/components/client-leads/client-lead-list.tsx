"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { FormField, Select, Textarea } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAddClientLead, useClientLeads, useDeleteClientLead, useMarkClientLead } from "@/hooks/use-client-leads";
import { ADDED_BY_HAND, clientLeadSchema, LEAD_STATUS_LABEL, type ClientLeadInput } from "@/lib/client-leads";
import { telHref } from "@/lib/sales";
import type { ClientLead, ClientPage } from "@/lib/types/database.types";
import { formatDateTime } from "@/lib/utils";

const TONE = { new: "warning", real: "success", not_real: "neutral" } as const;

export function ClientLeadList({ page }: { page: ClientPage }) {
  const { data: leads, isPending, isError } = useClientLeads(page.id);
  const mark = useMarkClientLead();
  const remove = useDeleteClientLead();
  const [adding, setAdding] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ClientLead | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inquiries</CardTitle>
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add a phone inquiry
        </Button>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-sm text-ink-400">
          Real means: in their area, asks about work they do, and can be reached. The client sees your marks.
        </p>
        {isPending ? (
          <p className="text-sm text-ink-400">Loading…</p>
        ) : isError ? (
          <p className="text-sm text-accent-danger">Couldn&apos;t load the inquiries. Refresh the page to try again.</p>
        ) : leads.length === 0 ? (
          <p className="text-sm text-ink-400">Nothing yet. New ones show up here and in your email.</p>
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {leads.map((lead) => (
              <li key={lead.id} className="flex flex-col gap-3 py-4 text-sm sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-ink-900 dark:text-white">
                    {lead.name}
                    <Badge tone={TONE[lead.status]}>{LEAD_STATUS_LABEL[lead.status]}</Badge>
                  </p>
                  <p className="text-ink-600 dark:text-ink-300">
                    <a href={telHref(lead.phone)} className="font-medium text-brand-600 dark:text-brand-300">{lead.phone}</a>
                    {[lead.town, lead.need].filter(Boolean).map((part) => ` · ${part}`)}
                  </p>
                  {lead.message && <p className="whitespace-pre-line break-words text-ink-600 dark:text-ink-300">{lead.message}</p>}
                  <p className="text-xs text-ink-400">
                    {formatDateTime(lead.created_at)} · {lead.source === ADDED_BY_HAND ? lead.source : `from ${lead.source}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant={lead.status === "real" ? "primary" : "outline"}
                    aria-pressed={lead.status === "real"}
                    disabled={mark.isPending}
                    onClick={() => mark.mutate({ id: lead.id, status: lead.status === "real" ? "new" : "real" })}
                  >
                    Real
                  </Button>
                  <Button
                    size="sm"
                    variant={lead.status === "not_real" ? "secondary" : "outline"}
                    aria-pressed={lead.status === "not_real"}
                    disabled={mark.isPending}
                    onClick={() => mark.mutate({ id: lead.id, status: lead.status === "not_real" ? "new" : "not_real" })}
                  >
                    Doesn&apos;t count
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${lead.name}`} onClick={() => setDeleting(lead)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <AddLeadDialog page={page} open={adding} onClose={() => setAdding(false)} />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        loading={remove.isPending}
        title="Delete this inquiry?"
        description="It disappears from the client's report too, and can't be brought back. To keep it but not count it, use Doesn't count."
      />
    </Card>
  );
}

const EMPTY: ClientLeadInput = { name: "", phone: "", email: "", town: "", need: "", message: "" };

function AddLeadDialog({ page, open, onClose }: { page: ClientPage; open: boolean; onClose: () => void }) {
  const add = useAddClientLead(page.id);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ClientLeadInput>({
    resolver: zodResolver(clientLeadSchema),
    defaultValues: EMPTY,
  });
  const onSubmit = handleSubmit((values) =>
    add.mutate(values, { onSuccess: () => { reset(EMPTY); onClose(); } })
  );

  return (
    <Dialog open={open} onClose={onClose} title="Add a phone inquiry" description="For people who rang the client instead of using the page.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Name" htmlFor="lead-name" error={errors.name?.message}>
            <Input id="lead-name" error={!!errors.name} {...register("name")} />
          </FormField>
          <FormField label="Phone" htmlFor="lead-phone" error={errors.phone?.message}>
            <Input id="lead-phone" type="tel" error={!!errors.phone} {...register("phone")} />
          </FormField>
          <FormField label="Town" htmlFor="lead-town" error={errors.town?.message}>
            <Input id="lead-town" {...register("town")} />
          </FormField>
          <FormField label="Needs" htmlFor="lead-need" error={errors.need?.message}>
            <Select id="lead-need" {...register("need")}>
              <option value="">Not said</option>
              {page.needs.map((need) => <option key={need} value={need}>{need}</option>)}
            </Select>
          </FormField>
        </div>
        <FormField label="What they said" htmlFor="lead-message" error={errors.message?.message}>
          <Textarea id="lead-message" rows={3} {...register("message")} />
        </FormField>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={add.isPending}>Add inquiry</Button>
        </div>
      </form>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, Textarea } from "@/components/ui/field";
import { useLogCall } from "@/hooks/use-calls";
import { callFormSchema, toLocalInputValue, type CallFormInput } from "@/lib/validations/call";
import { CALL_OUTCOMES, CALL_OUTCOME_LABEL, COMMON_OBJECTIONS } from "@/lib/sales";

interface LogCallDialogProps {
  open: boolean;
  onClose: () => void;
  customerId: string;
  customerName: string;
}

export function LogCallDialog({ open, onClose, customerId, customerName }: LogCallDialogProps) {
  const router = useRouter();
  const logCall = useLogCall();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CallFormInput>({ resolver: zodResolver(callFormSchema) });

  React.useEffect(() => {
    if (!open) return;
    reset({ outcome: undefined, called_at: toLocalInputValue(), objection: "", notes: "", callback_at: "" });
  }, [open, reset]);

  const outcome = watch("outcome");

  const onSubmit = handleSubmit(async (values) => {
    await logCall.mutateAsync({ customerId, values });
    router.refresh(); // server-rendered profile shows new task/stage
    onClose();
  });

  return (
    <Dialog open={open} onClose={onClose} title="Log call" description={`How did the call with ${customerName} go?`}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="Outcome" htmlFor="outcome" error={errors.outcome?.message}>
          <div id="outcome" className="grid grid-cols-2 gap-2">
            {CALL_OUTCOMES.map((o) => (
              <label
                key={o}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-700 has-[:checked]:border-brand-400 has-[:checked]:bg-brand-50 dark:border-ink-700 dark:text-ink-200 dark:has-[:checked]:bg-brand-500/15"
              >
                <input type="radio" value={o} className="accent-brand-500" {...register("outcome")} />
                {CALL_OUTCOME_LABEL[o]}
              </label>
            ))}
          </div>
        </FormField>

        <FormField label="Date & time" htmlFor="called_at" error={errors.called_at?.message}>
          <Input id="called_at" type="datetime-local" error={!!errors.called_at} {...register("called_at")} />
        </FormField>

        {outcome && outcome !== "no_answer" && (
          <FormField label="Objection" htmlFor="objection" error={errors.objection?.message}>
            <Input id="objection" list="objection-options" placeholder="e.g. Too expensive" {...register("objection")} />
            <datalist id="objection-options">
              {COMMON_OBJECTIONS.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </FormField>
        )}

        {outcome === "do_not_call" ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
            This takes them off every call list and closes their open tasks.
          </p>
        ) : (
          <FormField
            label="Callback date (optional)"
            htmlFor="callback_at"
            hint={
              outcome === "no_answer"
                ? "Leave empty to retry in 2 working days, up to 4 tries"
                : "Leave empty and the next reminder is set for you"
            }
            error={errors.callback_at?.message}
          >
            <Input id="callback_at" type="datetime-local" {...register("callback_at")} />
          </FormField>
        )}

        <FormField
          label="Notes (optional)"
          htmlFor="notes"
          hint={
            outcome === "do_not_call"
              ? "Write or dictate what was said."
              : "Write or dictate what was said. A follow-up email is drafted from this for you to check."
          }
          error={errors.notes?.message}
        >
          <Textarea id="notes" rows={3} {...register("notes")} />
        </FormField>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={logCall.isPending}>
            Save call
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

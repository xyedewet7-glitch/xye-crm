import { z } from "zod";
import { CALL_OUTCOMES } from "@/lib/sales";

export const callFormSchema = z.object({
  outcome: z.enum(CALL_OUTCOMES, { errorMap: () => ({ message: "Pick an outcome" }) }),
  called_at: z.string().min(1, "Enter the call time"),
  objection: z.string().max(200, "Too long").optional().or(z.literal("")),
  notes: z.string().max(2000, "Too long").optional().or(z.literal("")),
  callback_at: z.string().optional().or(z.literal("")),
});

export type CallFormInput = z.infer<typeof callFormSchema>;

/** Value for a datetime-local input, in the browser's timezone. */
export function toLocalInputValue(date = new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
}

export function toCallInsert(customerId: string, v: CallFormInput) {
  return {
    customer_id: customerId,
    outcome: v.outcome,
    called_at: new Date(v.called_at).toISOString(),
    objection: v.objection?.trim() || null,
    notes: v.notes?.trim() || null,
    callback_at: v.callback_at && v.outcome !== "do_not_call" ? new Date(v.callback_at).toISOString() : null,
  };
}

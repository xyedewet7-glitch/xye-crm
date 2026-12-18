import { z } from "zod";
import { SERVICES } from "@/lib/sales";

export const DEAL_STAGES = [
  "lead",
  "contacted",
  "proposal",
  "negotiation",
  "won",
  "lost",
] as const;

export const dealFormSchema = z.object({
  title: z.string().min(1, "Deal title is required").max(200, "Title is too long"),
  customer_id: z.string().min(1, "Select a customer"),
  value: z.coerce
    .number({ invalid_type_error: "Enter a valid amount" })
    .nonnegative("Value can't be negative")
    .max(1_000_000_000, "That value is too large")
    .refine((v) => Number.isFinite(v), "Enter a valid amount"),
  stage: z.enum(DEAL_STAGES),
  monthly_value: z.coerce
    .number({ invalid_type_error: "Enter a valid amount" })
    .nonnegative("Value can't be negative")
    .max(10_000_000, "That value is too large"),
  service: z.enum(SERVICES).or(z.literal("")).optional(),
});

export type DealFormInput = z.infer<typeof dealFormSchema>;

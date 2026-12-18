import { z } from "zod";
import { PIPELINE_STAGES, SERVICES } from "@/lib/sales";

export const CUSTOMER_STATUSES = ["lead", "active", "inactive"] as const;

export const customerFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(200, "Name is too long"),
  company: z
    .string()
    .max(200, "Company name is too long")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .max(40, "Phone number is too long")
    .optional()
    .or(z.literal("")),
  status: z.string().min(1, "Select a status"),
  pipeline_stage: z.enum(PIPELINE_STAGES),
  // RHF gives false/string/array for checkbox groups — normalise to an array.
  service_interest: z.preprocess(
    (v) => (Array.isArray(v) ? v : typeof v === "string" ? [v] : []),
    z.array(z.enum(SERVICES))
  ),
  industry: z.string().max(80, "Industry is too long").optional().or(z.literal("")),
});

export type CustomerFormInput = z.infer<typeof customerFormSchema>;

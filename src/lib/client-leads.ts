import { z } from "zod";
import type { ClientLeadStatus } from "@/lib/types/database.types";

/** Where clients' lead pages and reports live. */
const SITE = "https://www.northdesk.space";
export const leadPageUrl = (slug: string) => `${SITE}/c/${slug}`;
export const reportUrl = (token: string) => `${SITE}/r/${token}`;

export const LEAD_STATUS_LABEL: Record<ClientLeadStatus, string> = {
  new: "Not checked",
  real: "Real inquiry",
  not_real: "Doesn't count",
};

/** Source of an inquiry typed into the CRM, rather than one from the page. */
export const ADDED_BY_HAND = "added by hand";

export const DEFAULT_NEEDS = ["New septic system", "Replace an old system", "Drain field problem", "Something else"];

export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/['\u2019\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
}

export const toLines = (text: string) => [...new Set(text.split("\n").map((line) => line.trim()).filter(Boolean))];

const optional = (max: number) => z.string().trim().max(max);
const optionalEmail = z.string().trim().max(254).refine((v) => !v || z.string().email().safeParse(v).success, "That email doesn't look right");

export const clientPageSchema = z.object({
  customer_id: z.string(),
  business_name: z.string().trim().min(2, "Enter the business name").max(120),
  slug: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Small letters, numbers and dashes only")
    .refine((v) => v !== "sample", "That one is used by the example page"),
  headline: z.string().trim().min(5, "Enter a headline").max(120),
  intro: optional(400),
  phone: optional(40),
  area: optional(160),
  /** One on each line. */
  needs: z.string().superRefine((v, ctx) => {
    const lines = toLines(v);
    const message = !lines.length ? "Add at least one" : lines.length > 8 ? "Eight at most" : lines.some((l) => l.length > 120) ? "Keep each one short" : "";
    if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
  }),
  alert_email: optionalEmail,
  goal: z.number({ invalid_type_error: "Enter a number" }).int("Whole numbers only").min(1, "At least 1").max(1000),
  active: z.boolean(),
});
export type ClientPageInput = z.infer<typeof clientPageSchema>;

export const clientLeadSchema = z.object({
  name: z.string().trim().min(1, "Enter their name").max(120),
  phone: z.string().trim().max(40).refine((v) => v.replace(/\D/g, "").length >= 7, "Enter their phone number"),
  email: optionalEmail,
  town: optional(120),
  need: optional(120),
  message: optional(2000),
});
export type ClientLeadInput = z.infer<typeof clientLeadSchema>;

/** Empty boxes are saved as "nothing" rather than as empty text. */
export function blankToNull<T extends Record<string, unknown>>(values: T) {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === "" ? null : v])) as T;
}

import { z } from "zod";

export const profileFormSchema = z.object({
  full_name: z.string().min(1, "Enter your full name").max(200, "Name is too long"),
  company_name: z.string().max(200, "Company name is too long").optional().or(z.literal("")),
  role: z.string().max(100, "Role is too long").optional().or(z.literal("")),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;

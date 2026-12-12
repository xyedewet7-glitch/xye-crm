import { z } from "zod";

export const noteFormSchema = z.object({
  customer_id: z.string().min(1, "Select a customer"),
  content: z
    .string()
    .trim()
    .min(1, "Note can't be empty")
    .max(20_000, "Note is too long"),
});

export type NoteFormInput = z.infer<typeof noteFormSchema>;

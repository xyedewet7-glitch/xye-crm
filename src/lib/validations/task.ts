import { z } from "zod";

export const taskFormSchema = z.object({
  title: z.string().min(1, "Task title is required").max(200, "Title is too long"),
  customer_id: z.string().min(1, "Select a customer"),
  due_date: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
      "Enter a valid date"
    )
    .refine((value) => {
      if (!value) return true;
      const date = new Date(`${value}T00:00:00`);
      return !Number.isNaN(date.getTime());
    }, "That date doesn't exist"),
  completed: z.boolean(),
});

export type TaskFormInput = z.infer<typeof taskFormSchema>;

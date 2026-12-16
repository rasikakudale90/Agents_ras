import { z } from "zod";
import type { TaskPriority } from "./types";

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer.")
    .optional()
    .default(""),
  dueDateInput: z.string().optional().default(""),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
});

export type TaskFormValues = z.input<typeof taskFormSchema>;

export function validateTaskForm(values: {
  title: string;
  description: string;
  dueDateInput: string;
  priority: TaskPriority;
}): { ok: true; data: z.output<typeof taskFormSchema> } | { ok: false; fieldErrors: Record<string, string> } {
  const parsed = taskFormSchema.safeParse(values);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "_root");
    if (!fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return { ok: false, fieldErrors };
}

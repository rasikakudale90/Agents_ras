import { z } from "zod";
import {
  SORT_ORDERS,
  TASK_PRIORITIES,
  TASK_SORT_FIELDS,
  TASK_STATUS_FILTERS,
} from "@/server/domain/tasks/task";

export const MAX_TASK_PAGE_LIMIT = 100;
export const DEFAULT_TASK_PAGE_LIMIT = 20;

const isoDateTimeSchema = z
  .string()
  .trim()
  .min(1, "Date cannot be empty.")
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Must be a valid ISO 8601 date or timestamp.",
  })
  .transform((value) => new Date(value));

export const taskIdSchema = z.string().uuid("Invalid task id format.");

export const createTaskSchema = z
  .object({
    title: z
      .string({ required_error: "Title is required." })
      .trim()
      .min(1, "Title is required.")
      .max(200, "Title must be 200 characters or fewer."),
    description: z
      .string()
      .trim()
      .max(2000, "Description must be 2,000 characters or fewer.")
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : (val ?? null))),
    dueDate: isoDateTimeSchema.nullable().optional().transform((val) => val ?? null),
    priority: z.enum(TASK_PRIORITIES).default("MEDIUM"),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "Description must be 2,000 characters or fewer.")
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : val)),
    dueDate: isoDateTimeSchema.nullable().optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    completed: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided for update.",
  });

export const listTasksQuerySchema = z
  .object({
    status: z.enum(TASK_STATUS_FILTERS).default("all"),
    priority: z.enum(TASK_PRIORITIES).optional(),
    dueBefore: isoDateTimeSchema.optional(),
    dueAfter: isoDateTimeSchema.optional(),
    q: z
      .string()
      .trim()
      .max(200, "Search query must be 200 characters or fewer.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    sortBy: z.enum(TASK_SORT_FIELDS).default("createdAt"),
    sortOrder: z.enum(SORT_ORDERS).default("desc"),
    limit: z.coerce
      .number()
      .int()
      .min(1, "Limit must be at least 1.")
      .max(MAX_TASK_PAGE_LIMIT, `Limit cannot exceed ${MAX_TASK_PAGE_LIMIT}.`)
      .default(DEFAULT_TASK_PAGE_LIMIT),
    offset: z.coerce.number().int().min(0, "Offset cannot be negative.").default(0),
  })
  .strict();

export const pendingTasksQuerySchema = z
  .object({
    limit: z.coerce
      .number()
      .int()
      .min(1, "Limit must be at least 1.")
      .max(MAX_TASK_PAGE_LIMIT, `Limit cannot exceed ${MAX_TASK_PAGE_LIMIT}.`)
      .default(DEFAULT_TASK_PAGE_LIMIT),
  })
  .strict();

export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type ParsedCreateTaskInput = z.output<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type ParsedUpdateTaskInput = z.output<typeof updateTaskSchema>;
export type ListTasksQueryInput = z.input<typeof listTasksQuerySchema>;
export type ParsedListTasksQuery = z.output<typeof listTasksQuerySchema>;
export type PendingTasksQueryInput = z.input<typeof pendingTasksQuerySchema>;
export type ParsedPendingTasksQuery = z.output<typeof pendingTasksQuerySchema>;

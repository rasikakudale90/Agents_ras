import { NotFoundError, ValidationError } from "@/server/domain/shared/errors";
import type { TaskDTO, TaskPage, UserContext } from "@/server/domain/tasks/task";
import { taskRepository, type TaskRepository } from "@/server/repositories/task.repository";
import {
  createTaskSchema,
  listTasksQuerySchema,
  pendingTasksQuerySchema,
  taskIdSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type ListTasksQueryInput,
  type PendingTasksQueryInput,
  type UpdateTaskInput,
} from "@/server/validation/task.schemas";
import type { ZodError } from "zod";

function formatZodDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }
  return details;
}

function parseOrThrow<T>(
  result: { success: true; data: T } | { success: false; error: ZodError },
): T {
  if (!result.success) {
    throw new ValidationError("The request contains invalid fields.", formatZodDetails(result.error));
  }
  return result.data;
}

export class TaskService {
  constructor(private readonly repository: TaskRepository) {}

  async create(input: CreateTaskInput, context: UserContext): Promise<TaskDTO> {
    const parsed = parseOrThrow(createTaskSchema.safeParse(input));
    return this.repository.create(context.userId, parsed);
  }

  async list(input: ListTasksQueryInput, context: UserContext): Promise<TaskPage> {
    const parsed = parseOrThrow(listTasksQuerySchema.safeParse(input));
    return this.repository.list(context.userId, parsed);
  }

  async getById(id: string, context: UserContext): Promise<TaskDTO> {
    const parsedId = parseOrThrow(taskIdSchema.safeParse(id));
    const task = await this.repository.getById(context.userId, parsedId);
    if (!task) {
      throw new NotFoundError("Task not found.");
    }
    return task;
  }

  async update(id: string, input: UpdateTaskInput, context: UserContext): Promise<TaskDTO> {
    const parsedId = parseOrThrow(taskIdSchema.safeParse(id));
    const parsedInput = parseOrThrow(updateTaskSchema.safeParse(input));
    const updated = await this.repository.update(context.userId, parsedId, parsedInput);
    if (!updated) {
      throw new NotFoundError("Task not found.");
    }
    return updated;
  }

  async complete(id: string, context: UserContext): Promise<TaskDTO> {
    const parsedId = parseOrThrow(taskIdSchema.safeParse(id));
    const completed = await this.repository.complete(context.userId, parsedId);
    if (!completed) {
      throw new NotFoundError("Task not found.");
    }
    return completed;
  }

  async delete(id: string, context: UserContext): Promise<void> {
    const parsedId = parseOrThrow(taskIdSchema.safeParse(id));
    const deleted = await this.repository.delete(context.userId, parsedId);
    if (!deleted) {
      throw new NotFoundError("Task not found.");
    }
  }

  async getPending(input: PendingTasksQueryInput, context: UserContext): Promise<TaskDTO[]> {
    const parsed = parseOrThrow(pendingTasksQuerySchema.safeParse(input));
    return this.repository.getPending(context.userId, parsed.limit);
  }
}

export const taskService = new TaskService(taskRepository);

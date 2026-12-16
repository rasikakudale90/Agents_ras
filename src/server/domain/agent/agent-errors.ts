import { AppError } from "@/server/domain/shared/errors";

export class ProviderUnavailableError extends AppError {
  constructor(message = "AI assistant is currently unavailable. Classic task mode remains usable.") {
    super("PROVIDER_UNAVAILABLE", message, 503);
    this.name = "ProviderUnavailableError";
  }
}

export class AgentExecutionError extends AppError {
  constructor(message = "The assistant could not complete this request.") {
    super("INTERNAL_ERROR", message, 500);
    this.name = "AgentExecutionError";
  }
}

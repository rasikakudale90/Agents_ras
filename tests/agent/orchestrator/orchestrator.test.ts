import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { runAgentChat, STEP_LIMIT_FALLBACK_MESSAGE } from "@/server/agent/orchestrator";
import { parseEnv } from "@/server/config/env-schema";
import type { TaskDTO, UserContext } from "@/server/domain/tasks/task";
import type { TaskRepository } from "@/server/repositories/task.repository";
import { TaskService } from "@/server/services/task.service";

const USER_CTX: UserContext = { userId: "00000000-0000-4000-8000-000000000001" };
const TASK_ID = "11111111-1111-4000-8000-111111111111";

const TEST_ENV = parseEnv({
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://postgres:synthetic@localhost:5432/test",
  APP_TIMEZONE: "Asia/Kolkata",
  MAX_AGENT_STEPS: "2",
  MAX_OUTPUT_TOKENS: "512",
});

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: TASK_ID,
    title: "Submit assignment",
    description: null,
    dueDate: null,
    priority: "HIGH",
    completed: false,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

function createMockRepo(): TaskRepository {
  return {
    create: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
    complete: vi.fn(),
    delete: vi.fn(),
    getPending: vi.fn(),
  };
}

describe("AgentOrchestrator (runAgentChat)", () => {
  it("executes multi-step tool loop (model -> createTask -> model) and streams response", async () => {
    const repo = createMockRepo();
    const created = makeTask();
    vi.mocked(repo.create).mockResolvedValueOnce(created);
    const service = new TaskService(repo);

    let callCount = 0;
    const mockModel = new MockLanguageModelV4({
      doStream: async () => {
        callCount += 1;
        if (callCount === 1) {
          return {
            stream: simulateReadableStream({
              chunks: [
                {
                  type: "tool-call",
                  toolCallId: "call-1",
                  toolName: "createTask",
                  input: JSON.stringify({ title: "Submit assignment", priority: "HIGH" }),
                },
                {
                  type: "finish",
                  finishReason: { unified: "tool-calls", raw: "tool-calls" },
                  usage: {
                    inputTokens: { total: 20, noCache: 20, cacheRead: 0, cacheWrite: 0 },
                    outputTokens: { total: 10, text: 0, reasoning: 0 },
                  },
                },
              ],
            }),
          };
        }

        return {
          stream: simulateReadableStream({
            chunks: [
              { type: "text-start", id: "t-1" },
              { type: "text-delta", id: "t-1", delta: "Created task: Submit assignment." },
              { type: "text-end", id: "t-1" },
              {
                type: "finish",
                finishReason: { unified: "stop", raw: "stop" },
                usage: {
                  inputTokens: { total: 30, noCache: 30, cacheRead: 0, cacheWrite: 0 },
                  outputTokens: { total: 8, text: 8, reasoning: 0 },
                },
              },
            ],
          }),
        };
      },
    });

    const response = await runAgentChat({
      rawBody: { message: "Add a high priority task to submit assignment" },
      userContext: USER_CTX,
      modelOverride: mockModel,
      taskServiceOverride: service,
      envOverride: TEST_ENV,
    });

    const bodyText = await response.text();
    expect(response.status).toBe(200);
    expect(repo.create).toHaveBeenCalledTimes(1);
    expect(bodyText).toContain("Created task: Submit assignment.");
  });

  it("enforces MAX_AGENT_STEPS limit and never executes delete directly", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.getById).mockResolvedValue(makeTask());
    const service = new TaskService(repo);

    let modelCalls = 0;
    const loopingModel = new MockLanguageModelV4({
      doStream: async () => {
        modelCalls += 1;
        return {
          stream: simulateReadableStream({
            chunks: [
              {
                type: "tool-call",
                toolCallId: `call-${modelCalls}`,
                toolName: "deleteTask",
                input: JSON.stringify({ id: TASK_ID }),
              },
              {
                type: "finish",
                finishReason: { unified: "tool-calls", raw: "tool-calls" },
                usage: {
                  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
                  outputTokens: { total: 5, text: 0, reasoning: 0 },
                },
              },
            ],
          }),
        };
      },
    });

    const response = await runAgentChat({
      rawBody: { message: "Delete my assignment task" },
      userContext: USER_CTX,
      modelOverride: loopingModel,
      taskServiceOverride: service,
      envOverride: TEST_ENV,
    });

    const bodyText = await response.text();
    expect(modelCalls).toBe(2);
    expect(repo.delete).not.toHaveBeenCalled();
    expect(bodyText).toContain(STEP_LIMIT_FALLBACK_MESSAGE);
  });
});

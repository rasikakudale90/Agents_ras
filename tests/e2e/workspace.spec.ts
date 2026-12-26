import { createHmac } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Use existing process environment variables
  }
}

function buildTestSessionCookie(): string {
  const secret = process.env.AUTH_SECRET;
  const key = secret
    ? Buffer.from(secret, "utf8")
    : createHmac("sha256", "niyojan-v1-session-fallback")
        .update(process.env.DATABASE_URL ?? "")
        .digest();

  const payload = {
    userId: "00000000-0000-4000-8000-000000000001",
    email: "e2e@niyojan.local",
    name: "Rasika",
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", key).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

async function authenticateContext(context: BrowserContext): Promise<void> {
  await context.addCookies([
    {
      name: "niyojan_session",
      value: buildTestSessionCookie(),
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
    {
      name: "niyojan_session",
      value: buildTestSessionCookie(),
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

const SAMPLE_TASK = {
  id: "11111111-1111-4111-8111-111111111111",
  userId: "00000000-0000-4000-8000-000000000001",
  title: "Prepare release notes",
  description: "Summarize V1 changes",
  dueDate: null,
  priority: "HIGH" as const,
  completed: false,
  completedAt: null,
  createdAt: "2026-12-16T00:00:00.000Z",
  updatedAt: "2026-12-16T00:00:00.000Z",
};

test.describe("Classic & Agentic Workspaces", () => {
  test("Unauthenticated / redirects to themed /login page", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in to Niyojan" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });

  test("Classic Tasks CRUD, search/filter, and 360px layout", async ({ page, context }) => {
    await authenticateContext(context);
    let tasks = [SAMPLE_TASK];

    await page.route("**/api/health", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "ok", database: "connected" }),
      }),
    );

    await page.route("**/api/tasks**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());

      if (req.method() === "GET" && url.pathname === "/api/tasks") {
        const q = url.searchParams.get("q")?.toLowerCase() ?? "";
        const filtered = q
          ? tasks.filter((t) => t.title.toLowerCase().includes(q))
          : tasks;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            items: filtered,
            total: filtered.length,
            limit: 50,
            offset: 0,
          }),
        });
      }

      if (req.method() === "POST" && url.pathname === "/api/tasks") {
        const body = req.postDataJSON() as { title: string; priority?: "LOW" | "MEDIUM" | "HIGH" };
        const created = {
          ...SAMPLE_TASK,
          id: "22222222-2222-4222-8222-222222222222",
          title: body.title,
          priority: body.priority ?? "MEDIUM",
        };
        tasks = [created, ...tasks];
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(created),
        });
      }

      if (req.method() === "POST" && url.pathname.endsWith("/complete")) {
        const id = url.pathname.split("/")[3];
        tasks = tasks.map((t) => (t.id === id ? { ...t, completed: true } : t));
        const updated = tasks.find((t) => t.id === id);
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(updated),
        });
      }

      if (req.method() === "DELETE") {
        const id = url.pathname.split("/")[3];
        tasks = tasks.filter((t) => t.id !== id);
        return route.fulfill({ status: 204, body: "" });
      }

      return route.continue();
    });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Your tasks" })).toBeVisible();
    await expect(page.getByText("Prepare release notes")).toBeVisible();

    // Verify no horizontal overflow at 360px
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    // Create a new task
    await page.getByRole("button", { name: /Add Task/i }).click();
    const createDialog = page.getByRole("dialog", { name: /Add task/i });
    await createDialog.getByRole("textbox", { name: /Title/i }).fill("Ship UI polish");
    await createDialog.getByRole("button", { name: /^Add task$/i }).click();
    await expect(page.getByText("Ship UI polish")).toBeVisible();

    // Complete task
    await page.getByRole("checkbox", { name: /Complete "Ship UI polish"/i }).click();
    await expect(page.getByRole("checkbox", { name: /Mark "Ship UI polish" as pending/i })).toBeVisible();

    // Confirmed delete
    await page.getByRole("button", { name: /Delete "Prepare release notes"/i }).click();
    await expect(page.getByRole("dialog", { name: /Delete task/i })).toBeVisible();
    await page.getByRole("button", { name: /^Delete task$/i }).click();
    await expect(page.getByText("Prepare release notes")).toHaveCount(0);
  });

  test("Agentic welcome, mocked stream, and delete confirmation card", async ({ page, context }) => {
    await authenticateContext(context);
    await page.route("**/api/health", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "ok", database: "connected" }),
      }),
    );

    await page.route("**/api/conversations", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      }),
    );

    await page.route("**/api/conversations/conv-1", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          conversation: {
            id: "conv-1",
            userId: "00000000-0000-4000-8000-000000000001",
            title: "Delete old task",
            createdAt: "2026-12-16T00:00:00.000Z",
            updatedAt: "2026-12-16T00:00:00.000Z",
          },
          messages: [
            {
              id: "m1",
              conversationId: "conv-1",
              role: "user",
              parts: [{ type: "text", text: "Delete Prepare release notes" }],
              status: "completed",
              createdAt: "2026-12-16T00:00:00.000Z",
            },
            {
              id: "m2",
              conversationId: "conv-1",
              role: "assistant",
              parts: [
                {
                  type: "tool-result",
                  toolCallId: "tc-1",
                  toolName: "deleteTask",
                  output: {
                    ok: true,
                    data: {
                      confirmationId: "conf-1",
                      taskId: SAMPLE_TASK.id,
                      taskTitle: SAMPLE_TASK.title,
                      status: "AWAITING_CONFIRMATION",
                      message: "Confirm deletion",
                    },
                  },
                },
                {
                  type: "text",
                  text: "Please confirm if you want me to delete Prepare release notes.",
                },
              ],
              status: "completed",
              createdAt: "2026-12-16T00:00:01.000Z",
            },
          ],
        }),
      }),
    );

    await page.route("**/api/chat", (route) => {
      const sse = [
        `data: ${JSON.stringify({ type: "tool-input-available", toolCallId: "tc-1", toolName: "deleteTask", input: { id: SAMPLE_TASK.id } })}`,
        `data: ${JSON.stringify({
          type: "tool-output-available",
          toolCallId: "tc-1",
          output: {
            ok: true,
            data: {
              confirmationId: "conf-1",
              taskId: SAMPLE_TASK.id,
              taskTitle: SAMPLE_TASK.title,
              status: "AWAITING_CONFIRMATION",
              message: "Confirm deletion",
            },
          },
        })}`,
        `data: ${JSON.stringify({ type: "text-delta", id: "txt-1", delta: "Please confirm if you want me to delete Prepare release notes." })}`,
        "data: [DONE]",
      ].join("\n\n") + "\n\n";

      return route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "X-Conversation-Id": "conv-1",
        },
        body: sse,
      });
    });

    await page.route("**/api/confirmations/conf-1/confirm", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: "conf-1", status: "CONFIRMED" }),
      }),
    );

    await page.route("**/api/tasks**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], total: 0, limit: 50, offset: 0 }),
      }),
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/agent");

    await expect(page.getByRole("heading", { name: /How can I help with your tasks/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Add a task/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Show pending tasks/i })).toBeVisible();

    await page.getByLabel("Message the task assistant").fill("Delete Prepare release notes");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText("Confirm task deletion")).toBeVisible();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByText(/Deleted “Prepare release notes”/i)).toBeVisible();
  });

  test("Agentic pre-commit update preview card and ambiguity clarification chips", async ({
    page,
    context,
  }) => {
    await authenticateContext(context);

    await page.route("**/api/health", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "ok", database: "connected" }),
      }),
    );

    await page.route("**/api/conversations", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      }),
    );

    let chatTurn = 0;
    await page.route("**/api/conversations/conv-upd", (route) => {
      const turn1Messages = [
        {
          id: "m1",
          conversationId: "conv-upd",
          role: "user",
          parts: [{ type: "text", text: "Update Call client priority" }],
          status: "completed",
          createdAt: "2026-12-16T00:00:00.000Z",
        },
        {
          id: "m2",
          conversationId: "conv-upd",
          role: "assistant",
          parts: [
            {
              type: "tool-result",
              toolCallId: "tc-list",
              toolName: "getAllTasks",
              output: {
                ok: true,
                data: {
                  items: [
                    {
                      id: "11111111-1111-4111-8111-111111111111",
                      title: "Call client",
                      priority: "HIGH",
                      dueDate: null,
                      completed: false,
                    },
                    {
                      id: "22222222-2222-4222-8222-222222222222",
                      title: "Call client",
                      priority: "LOW",
                      dueDate: null,
                      completed: false,
                    },
                  ],
                },
              },
            },
            {
              type: "text",
              text: "I found two Call client tasks. Which one would you like to update?",
            },
          ],
          status: "completed",
          createdAt: "2026-12-16T00:00:01.000Z",
        },
      ];

      const turn2Messages =
        chatTurn >= 2
          ? [
              ...turn1Messages,
              {
                id: "m3",
                conversationId: "conv-upd",
                role: "user",
                parts: [
                  {
                    type: "text",
                    text: 'I mean "Call client" (HIGH, No due date, id: 11111111-1111-4111-8111-111111111111)',
                  },
                ],
                status: "completed",
                createdAt: "2026-12-16T00:00:02.000Z",
              },
              {
                id: "m4",
                conversationId: "conv-upd",
                role: "assistant",
                parts: [
                  {
                    type: "tool-result",
                    toolCallId: "tc-upd",
                    toolName: "updateTask",
                    output: {
                      ok: true,
                      data: {
                        confirmationId: "conf-upd",
                        actionType: "UPDATE_TASK",
                        taskId: "11111111-1111-4111-8111-111111111111",
                        taskTitle: "Call client",
                        changes: [
                          {
                            field: "priority",
                            label: "Priority",
                            before: "HIGH",
                            after: "MEDIUM",
                          },
                        ],
                        status: "AWAITING_CONFIRMATION",
                        message: "Preview ready",
                      },
                    },
                  },
                  {
                    type: "text",
                    text: "Please review the update preview below.",
                  },
                ],
                status: "completed",
                createdAt: "2026-12-16T00:00:03.000Z",
              },
            ]
          : turn1Messages;

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          conversation: {
            id: "conv-upd",
            userId: "00000000-0000-4000-8000-000000000001",
            title: "Update Call client",
            createdAt: "2026-12-16T00:00:00.000Z",
            updatedAt: "2026-12-16T00:00:00.000Z",
          },
          messages: turn2Messages,
        }),
      });
    });

    await page.route("**/api/chat", (route) => {
      chatTurn += 1;
      if (chatTurn === 1) {
        const sse =
          [
            `data: ${JSON.stringify({ type: "tool-input-available", toolCallId: "tc-list", toolName: "getAllTasks", input: { q: "Call client" } })}`,
            `data: ${JSON.stringify({
              type: "tool-output-available",
              toolCallId: "tc-list",
              output: {
                ok: true,
                data: {
                  items: [
                    {
                      id: "11111111-1111-4111-8111-111111111111",
                      title: "Call client",
                      priority: "HIGH",
                      dueDate: null,
                      completed: false,
                    },
                    {
                      id: "22222222-2222-4222-8222-222222222222",
                      title: "Call client",
                      priority: "LOW",
                      dueDate: null,
                      completed: false,
                    },
                  ],
                },
              },
            })}`,
            `data: ${JSON.stringify({ type: "text-delta", id: "txt-1", delta: "I found two Call client tasks. Which one would you like to update?" })}`,
            "data: [DONE]",
          ].join("\n\n") + "\n\n";

        return route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream",
            "X-Conversation-Id": "conv-upd",
          },
          body: sse,
        });
      }

      const sse =
        [
          `data: ${JSON.stringify({ type: "tool-input-available", toolCallId: "tc-upd", toolName: "updateTask", input: { id: "11111111-1111-4111-8111-111111111111", priority: "MEDIUM" } })}`,
          `data: ${JSON.stringify({
            type: "tool-output-available",
            toolCallId: "tc-upd",
            output: {
              ok: true,
              data: {
                confirmationId: "conf-upd",
                actionType: "UPDATE_TASK",
                taskId: "11111111-1111-4111-8111-111111111111",
                taskTitle: "Call client",
                changes: [
                  { field: "priority", label: "Priority", before: "HIGH", after: "MEDIUM" },
                ],
                status: "AWAITING_CONFIRMATION",
                message: "Preview ready",
              },
            },
          })}`,
          `data: ${JSON.stringify({ type: "text-delta", id: "txt-2", delta: "Please review the update preview below." })}`,
          "data: [DONE]",
        ].join("\n\n") + "\n\n";

      return route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "X-Conversation-Id": "conv-upd",
        },
        body: sse,
      });
    });

    await page.route("**/api/confirmations/conf-upd/confirm", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: "conf-upd", status: "EXECUTED" }),
      }),
    );

    await page.route("**/api/tasks**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], total: 0, limit: 50, offset: 0 }),
      }),
    );

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/agent");

    await page.getByLabel("Message the task assistant").fill("Update Call client priority");
    await page.getByRole("button", { name: "Send message" }).click();

    // Ambiguity clarification chip renders with distinguishing details
    const highChip = page.getByRole("button", { name: /Call client · HIGH · No due date/i });
    await expect(highChip).toBeVisible();
    await highChip.click();

    // Pre-commit update preview card renders diff and confirms
    await expect(page.getByText("Preview task update")).toBeVisible();
    await expect(page.getByText("Priority:")).toBeVisible();
    await page.getByRole("button", { name: "Confirm update" }).click();
    await expect(page.getByText(/Updated “Call client”/i)).toBeVisible();
  });
});

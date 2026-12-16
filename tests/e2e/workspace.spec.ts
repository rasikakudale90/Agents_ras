import { expect, test } from "@playwright/test";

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
  test("Classic Tasks CRUD, search/filter, and 360px layout", async ({ page }) => {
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
    await createDialog.getByLabel(/Title/i).fill("Ship UI polish");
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

  test("Agentic welcome, mocked stream, and delete confirmation card", async ({ page }) => {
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
});

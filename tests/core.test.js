import test from "node:test";
import assert from "node:assert/strict";
import { metrics, task, password } from "../server/utils/validation.js";
import { requestAdvice, validateResult } from "../server/services/assistant.js";
test("deadlines exclude completed and undated tasks", () => {
  assert.deepEqual(
    metrics([{ status: "Done", due: "2000-01-01" }, { due: "2000-02-03" }, {}]),
    { total: 3, done: 1, pending: 2, overdue: 1, percent: 33 },
  );
  assert.equal(metrics([]).percent, 0);
});
test("invalid dates, priorities and bcrypt truncation rejected", () => {
  for (const input of [
    { due: "2025-02-29" },
    { priority: "Urgent" },
    { status: "Blocked" },
  ])
    assert.throws(() => task.partial().parse(input));
  assert.throws(() => password.parse("á".repeat(37)));
});
test("AI drafts and summaries require structured content", () => {
  assert.throws(() => validateResult("generate", "{}"));
  assert.equal(
    validateResult(
      "generate",
      JSON.stringify({
        tasks: [
          { title: "Review", description: "Check layout", priority: "Low" },
        ],
      }),
    ).tasks.length,
    1,
  );
  const summary = {
    progress: "Moving forward",
    completed: "Review finished",
    pending: "Testing",
    overdue: "No dates passed",
    blockers: "None identified",
    next: "Start testing",
  };
  assert.deepEqual(validateResult("summary", JSON.stringify(summary)), summary);
  assert.throws(() =>
    validateResult("summary", JSON.stringify({ ...summary, progress: "99%" })),
  );
});
test("priority suggestions resolve only to known open tasks", () => {
  const suggestions = [0, 1, 0, 9].map((index) => ({
    index,
    priority: "High",
    reason: "Due soon",
  }));
  const result = validateResult("priorities", JSON.stringify({ suggestions }), [
    { id: "a" },
    { status: "Done" },
  ]);
  assert.deepEqual(
    result.suggestions.map((s) => s.task),
    ["a"],
  );
});
test("provider failures and invalid JSON are contained", async () => {
  for (const status of [429, 500, 0]) {
    const client = {
      chat: {
        completions: {
          create: async () => {
            if (status) throw { status };
            return { choices: [{ message: { content: "invalid" } }] };
          },
        },
      },
    };
    await assert.rejects(requestAdvice("generate", {}, [], client), {
      status: status === 429 ? 429 : 502,
    });
  }
});

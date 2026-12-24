import { test } from "node:test";
import assert from "node:assert/strict";
import { planCoverage } from "../client/src/services/coverage.js";
const people = ["A", "B", "C"].map((name) => ({ name, _id: name }));
const task = {
  _id: "1",
  assigned: "A",
  due: "2027-06-03",
  priority: "High",
  project: "p",
};
const plan = (tasks, extra = {}) =>
  planCoverage({ tasks, people, away: "A", until: "2027-06-04", ...extra });
test("cover includes overdue work and excludes completed, undated and later tasks", () => {
  const { rows, undated } = plan([
    task,
    { ...task, due: "" },
    { ...task, status: "Done" },
    { ...task, due: "2027-06-05" },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(undated, 1);
});
test("spread same-day deadlines and honor overrides without mutating tasks", () => {
  const second = { ...task, _id: "2", priority: "Low" };
  const result = plan([second, task], { choices: { 1: "C" } });
  assert.deepEqual(
    result.rows.map((r) => r.person._id),
    ["C", "B"],
  );
  assert.deepEqual(
    result.load.map((l) => l.after),
    [1, 1],
  );
  assert.equal(task.assigned, "A");
});
test("existing deadlines, unavailable people and no coverage", () => {
  const tasks = [task, { ...task, assigned: "B" }];
  assert.equal(plan(tasks).rows[0].person.name, "C");
  assert.equal(plan(tasks, { excluded: ["C"] }).rows[0].collisions, 1);
  assert.equal(plan(tasks, { excluded: ["B", "C"] }).rows[0].person, undefined);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { agendaFor } from "../client/src/services/agenda.js";
import { meetingCode } from "../server/controllers/meetings.js";
test("Meet accepts codes and strips Google account parameters", () => {
  assert.equal(meetingCode.parse(" ABC-defg-HIJ "), "abc-defg-hij");
  assert.equal(
    meetingCode.parse("https://meet.google.com/abc-defg-hij?authuser=2"),
    "abc-defg-hij",
  );
  for (const link of [
    "https://example.org/abc-defg-hij",
    "https://meet.google.com@invalid.com/abc-defg-hij",
    "https://meet.google.com/abc-defg-hij/other",
    "javascript:alert(1)",
    "",
  ])
    assert.throws(() => meetingCode.parse(link));
});
test("Agenda selects three open tasks within the current project", () => {
  const item = {
    title: "Later",
    project: "a",
    status: "To Do",
    priority: "Low",
    due: "2027-01-05",
  };
  const rows = [
    item,
    { ...item, title: "High", priority: "High", due: "" },
    { ...item, title: "Today", due: "2027-01-03" },
    { ...item, title: "Late", due: "2027-01-02" },
    { ...item, status: "Done", due: "2027-01-01" },
    { ...item, project: "b", due: "2027-01-01" },
  ];
  assert.deepEqual(
    agendaFor(rows, "a", "2027-01-03").map((t) => t.title),
    ["Late", "Today", "High"],
  );
});

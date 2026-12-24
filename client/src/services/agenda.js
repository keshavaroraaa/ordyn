export function agendaFor(
  tasks,
  projectId,
  today = new Date().toISOString().slice(0, 10),
) {
  const rank = { High: 0, Medium: 1, Low: 2 };
  function group(t) {
    if (t.due && t.due < today) return 0;
    if (t.due === today) return 1;
    if (t.priority === "High") return 2;
    return 3;
  }
  return tasks
    .filter((t) => t.project === projectId && t.status !== "Done")
    .sort(
      (a, b) =>
        group(a) - group(b) ||
        (a.due || "~").localeCompare(b.due || "~") ||
        rank[a.priority] - rank[b.priority] ||
        a.title.localeCompare(b.title),
    )
    .slice(0, 3);
}

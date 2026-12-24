export function dayFromNow(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

// Count a proposed handoff before choosing a teammate for the next task.
export function planCoverage({
  tasks,
  people,
  away,
  until,
  excluded = [],
  choices = {},
}) {
  const open = tasks.filter((t) => t.status !== "Done");
  const candidates = people.filter(
    (p) => p._id !== away && !excluded.includes(p._id),
  );
  const load = candidates.map((person) => {
    const owned = open.filter((t) => t.assigned === person._id);
    return {
      person,
      before: owned.length,
      after: owned.length,
      dates: owned.map((t) => t.due),
      projects: new Set(
        tasks.filter((t) => t.assigned === person._id).map((t) => t.project),
      ),
    };
  });
  const rank = { High: 0, Medium: 1, Low: 2 };
  const affected = open
    .filter((t) => t.assigned === away && t.due && t.due <= until)
    .sort(
      (a, b) =>
        a.due.localeCompare(b.due) ||
        rank[a.priority] - rank[b.priority] ||
        a._id.localeCompare(b._id),
    );
  const rows = affected.map((task) => {
    const options = load.map((item) => ({
      item,
      collisions: item.dates.filter((d) => d === task.due).length,
      known: item.projects.has(task.project),
    }));
    options.sort(
      (a, b) =>
        a.collisions - b.collisions ||
        a.item.after - b.item.after ||
        Number(b.known) - Number(a.known) ||
        a.item.person.name.localeCompare(b.item.person.name),
    );
    const selected =
      options.find((o) => o.item.person._id === choices[task._id]) ||
      options[0];
    if (!selected) return { task };
    const { item, collisions, known } = selected;
    item.after++;
    item.dates.push(task.due);
    return { task, person: item.person, collisions, known };
  });
  return {
    load,
    rows,
    undated: open.filter((t) => t.assigned === away && !t.due).length,
  };
}

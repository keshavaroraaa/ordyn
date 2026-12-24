import { useState } from "react";
import { ArrowRight, Copy, Check, RotateCcw } from "lucide-react";
import { Avatar, Field, date } from "./ui";
import { dayFromNow, planCoverage } from "../services/coverage";
export default function CoverPlan({
  user,
  members,
  tasks,
  projects,
  save,
  base,
  busy,
  reset,
  onPerson,
}) {
  const people = members.map((m) => m.user);
  const [away, setAway] = useState(user._id);
  const [until, setUntil] = useState(dayFromNow(7));
  const [choices, setChoices] = useState({});
  const [excluded, setExcluded] = useState([]);
  const [copied, setCopied] = useState("");
  const [history, setHistory] = useState([]);
  const absent = people.find((p) => p._id === away);
  const { load, rows, undated } = planCoverage({
    tasks,
    people,
    away,
    until,
    choices,
    excluded,
  });
  const projectName = (t) =>
    projects.find((p) => p._id === t.project)?.name || "Project";
  function clear() {
    setChoices({});
    setCopied("");
  }
  function assign({ task, person }) {
    if (
      !window.confirm(
        "Assign “" +
          task.title +
          "” to " +
          person.name +
          "? This changes the owner on the board.",
      )
    )
      return;
    save(
      base + "/tasks/" + task._id,
      "PATCH",
      { assigned: person._id },
      "Assigned to " + person.name,
      () => {
        setHistory((h) => [task.title + " → " + person.name, ...h]);
        setCopied("");
      },
    );
  }
  async function copy() {
    const lines = rows
      .filter((r) => r.person)
      .map(
        ({ task, person }) =>
          projectName(task) +
          " / " +
          task.title +
          " · " +
          task.due +
          " → " +
          person.name,
      );
    try {
      await navigator.clipboard.writeText(
        [
          "Proposed cover for " + absent.name + " through " + until,
          ...lines,
        ].join("\n"),
      );
      setCopied("Copied");
    } catch {
      setCopied("Copy blocked by browser");
    }
  }
  return (
    <div className="coverage">
      <div className="cover-inputs">
        <Field
          label="Who’s away?"
          options={people.map((p) => ({ value: p._id, label: p.name }))}
          value={away}
          onChange={(e) => {
            setAway(e.target.value);
            onPerson?.(e.target.selectedOptions[0].text);
            setExcluded([]);
            clear();
          }}
        />
        <Field
          label="Away through"
          type="date"
          min={dayFromNow(0)}
          value={until}
          onChange={(e) => {
            setUntil(e.target.value);
            clear();
          }}
        />
      </div>
      {!absent || until < dayFromNow(0) ? (
        <p>Choose a teammate and a date from today onward.</p>
      ) : (
        <>
          <div className="plan-head row">
            <h3>Open tasks · before → after</h3>
            {reset && (
              <button
                className="quiet ml-auto"
                onClick={() => {
                  reset();
                  setAway(user._id);
                  setUntil(dayFromNow(7));
                  setHistory([]);
                  setExcluded([]);
                  clear();
                }}
              >
                <RotateCcw />
                Reset
              </button>
            )}
          </div>
          <div className="load-strip">
            {people
              .filter((p) => p._id !== away)
              .map((p) => {
                const item = load.find((l) => l.person === p);
                return (
                  <label key={p._id}>
                    <input
                      type="checkbox"
                      checked={!!item}
                      onChange={() => {
                        setExcluded(
                          item
                            ? [...excluded, p._id]
                            : excluded.filter((id) => id !== p._id),
                        );
                        clear();
                      }}
                    />
                    <Avatar user={p} />
                    <span>{p.name}</span>
                    <b>{item ? item.before + " → " + item.after : "Out"}</b>
                  </label>
                );
              })}
          </div>
          {people.length === 1 ? (
            <p>Invite a teammate from Team to share your work.</p>
          ) : (
            <p>
              Uncheck anyone who’s unavailable. Counts show tasks, not hours.
            </p>
          )}
          <div className="plan-head row">
            <h3 aria-live="polite">
              {rows.length} {rows.length === 1 ? "task" : "tasks"} to cover
            </h3>
            {!!rows.length && !!load.length && (
              <button className="ml-auto" onClick={copy}>
                {copied === "Copied" ? <Check /> : <Copy />}
                {copied || "Copy plan"}
              </button>
            )}
          </div>
          {!rows.length && (
            <p className="clear-plan">
              No open deadlines through {date(until)}.
            </p>
          )}
          {rows.map((row) => {
            const { task, person, collisions, known } = row;
            return (
              <div key={task._id} className="handoff">
                <div>
                  <strong>{task.title}</strong>
                  <p>
                    {projectName(task)} ·{" "}
                    {task.due < dayFromNow(0) ? "Overdue" : "Due"}{" "}
                    {date(task.due)}
                  </p>
                </div>
                {person ? (
                  <>
                    <div>
                      <select
                        aria-label={"Cover for " + task.title}
                        value={person._id}
                        onChange={(e) => {
                          setChoices({
                            ...choices,
                            [task._id]: e.target.value,
                          });
                          setCopied("");
                        }}
                      >
                        {load.map(({ person: p }) => (
                          <option key={p._id} value={p._id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <p className={collisions ? "danger" : ""}>
                        {collisions
                          ? collisions + " other due that day"
                          : known
                            ? "Knows project · no clash"
                            : "No same-day deadline"}
                      </p>
                    </div>
                    <button disabled={busy} onClick={() => assign(row)}>
                      Assign <ArrowRight />
                    </button>
                  </>
                ) : (
                  <p>Select someone available above.</p>
                )}
              </div>
            );
          })}
          {undated > 0 && <p>{undated} without a due date excluded.</p>}
          <details>
            <summary>How are people suggested?</summary>
            <p>
              We include overdue work and open deadlines through the selected
              date (UTC). We start with the earliest deadline, then high
              priority. For each task we prefer fewer same-day deadlines, then
              fewer open tasks, then someone with prior work on the project.
              Your edits update the remaining suggestions.
            </p>
          </details>
        </>
      )}
      {history.length > 0 && (
        <div className="history">
          <b>Assigned this session</b>
          {history.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}
    </div>
  );
}

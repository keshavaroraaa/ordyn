import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { Field, priorities } from "../components/ui";
import { api } from "../services/api";
const modes = {
  generate: "Generate tasks",
  summary: "Project summary",
  priorities: "Suggest priorities",
};
export default function Assistant(ctx) {
  const [params] = useSearchParams();
  const [project, setProject] = useState(
    ctx.projects.find((p) => p._id === params.get("project"))?._id ||
      ctx.projects[0]?._id,
  );
  const [mode, setMode] = useState(
    params.get("mode") === "summary" ? "summary" : "generate",
  );
  return (
    <div className="assistant-content">
      <section className="welcome">
        <h1>
          AI <em>Assistant</em>
        </h1>
        <p>Choose a project. Review every suggestion before saving.</p>
        <img alt="" src="/companion.svg" />
      </section>
      {!ctx.projects.length ? (
        <Link to="/projects">Open Projects to get started</Link>
      ) : (
        <>
          <div className="my-6">
            <Field
              label="Project"
              value={project}
              onChange={(e) => setProject(e.target.value)}
              options={ctx.projects.map((p) => ({
                value: p._id,
                label: p.name,
              }))}
            />
          </div>
          <div className="row flex-wrap modes">
            {Object.entries(modes).map(([key, label]) => (
              <button
                className={mode === key ? "primary" : ""}
                key={key}
                onClick={() => setMode(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <Review key={project + mode} {...ctx} mode={mode} project={project} />
        </>
      )}
    </div>
  );
}
function Review({ base, project, mode, tasks, busy, save }) {
  const path = base + "/projects/" + project;
  const [rows, setRows] = useState([]);
  const ai = useMutation({
    mutationFn: (objective) => api(path + "/ai/" + mode, "POST", { objective }),
    onSuccess: (data) =>
      setRows(
        data.tasks?.map((t) => ({ ...t, selected: true })) ||
          data.suggestions ||
          [],
      ),
  });
  const { metrics, ...summary } = ai.data || {};
  function update(index, data) {
    setRows(rows.map((r, i) => (i === index ? { ...r, ...data } : r)));
  }
  const selected = rows.filter((r) => r.selected);
  return (
    <>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          setRows([]);
          ai.mutate(e.target.elements.objective?.value);
        }}
      >
        {mode === "generate" && (
          <Field
            label="Project objective"
            name="objective"
            rows={4}
            maxLength={1500}
            required
            placeholder="What should the team accomplish?"
          />
        )}
        <p>
          Groq receives project details{" "}
          {mode === "generate" ? "and your objective" : "and task content"}.
          Leave out sensitive information.
        </p>
        <button className="primary self-start" disabled={ai.isPending || busy}>
          <Sparkles />
          {ai.isPending ? "Analyzing…" : modes[mode]}
        </button>
        {ai.error && <p role="alert">{ai.error.message}</p>}
      </form>
      {ai.isSuccess && mode === "summary" && (
        <section className="panel">
          <h2>
            {metrics.percent}% complete · {metrics.done}/{metrics.total} tasks
          </h2>
          <p>
            {metrics.pending} pending · {metrics.overdue} overdue
          </p>
          {Object.entries(summary).map(([key, text]) => (
            <div className="entry" key={key}>
              <b className="capitalize">{key}</b>
              <p>{text}</p>
            </div>
          ))}
        </section>
      )}
      {mode === "generate" && rows.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(
              path + "/tasks",
              "POST",
              {
                tasks: selected.map(({ title, priority, description }) => ({
                  title,
                  priority,
                  description,
                  due: "",
                  status: "To Do",
                  assigned: null,
                })),
              },
              "Tasks added",
              () => setRows([]),
            );
          }}
        >
          {rows.map((row, i) => (
            <section key={i} className="panel grid gap-3">
              <label>
                <input
                  type="checkbox"
                  checked={row.selected}
                  onChange={(e) => update(i, { selected: e.target.checked })}
                />{" "}
                Include task {i + 1}
              </label>
              {["title", "description", "priority"].map((key) => (
                <Field
                  key={key}
                  label={key}
                  value={row[key]}
                  disabled={!row.selected}
                  required={key === "title"}
                  options={key === "priority" ? priorities : null}
                  rows={key === "description" ? 3 : undefined}
                  maxLength={key === "title" ? 140 : 1200}
                  onChange={(e) => update(i, { [key]: e.target.value })}
                />
              ))}
            </section>
          ))}
          <button disabled={busy || !selected.length} className="primary">
            Confirm {selected.length} tasks
          </button>
        </form>
      )}
      {mode === "priorities" &&
        ai.isSuccess &&
        (!rows.length ? (
          <p>No remaining changes suggested.</p>
        ) : (
          rows.map((row) => {
            const task = tasks.find((t) => t._id === row.task);
            function dismiss() {
              setRows(rows.filter((r) => r !== row));
            }
            return (
              task && (
                <article key={row.task} className="panel">
                  <h2>{task.title}</h2>
                  <b>
                    {task.priority} → {row.priority}
                  </b>
                  <p>{row.reason}</p>
                  <div className="row mt-4">
                    <button
                      disabled={busy}
                      onClick={() =>
                        save(
                          base + "/tasks/" + task._id,
                          "PATCH",
                          { priority: row.priority },
                          "Priority updated",
                          dismiss,
                        )
                      }
                    >
                      Accept
                    </button>
                    <button disabled={busy} onClick={dismiss}>
                      Reject
                    </button>
                  </div>
                </article>
              )
            );
          })
        ))}
    </>
  );
}

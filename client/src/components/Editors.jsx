import { useNavigate } from "react-router-dom";
import { Field, Modal, priorities, statuses } from "./ui";
export function ProjectForm({ project, base, close, save, busy }) {
  const navigate = useNavigate();
  const path = base + "/projects" + (project ? "/" + project._id : "");
  return (
    <Modal title={project ? "Project settings" : "New project"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(
            path,
            project ? "PATCH" : "POST",
            Object.fromEntries(new FormData(e.target)),
            "Project saved",
            (p) => {
              close();
              navigate("/projects/" + p._id);
            },
          );
        }}
      >
        <Field
          label="Project name"
          name="name"
          defaultValue={project?.name}
          required
          maxLength={80}
        />
        <Field
          label="Description"
          rows={5}
          name="description"
          maxLength={2000}
          defaultValue={project?.description}
        />
        <button disabled={busy} className="primary">
          {project ? "Save changes" : "Create project"}
        </button>
        {project && (
          <button
            disabled={busy}
            className="danger"
            type="button"
            onClick={() => {
              if (confirm("Delete this project and all its tasks permanently?"))
                save(path, "DELETE", {}, "Project deleted", () => {
                  close();
                  navigate("/projects");
                });
            }}
          >
            Delete project
          </button>
        )}
      </form>
    </Modal>
  );
}
export function TaskForm({
  projectId,
  projects,
  task,
  members,
  base,
  save,
  close,
  busy,
}) {
  const existing = !!task._id;
  const path = base + "/tasks/" + task._id;
  return (
    <Modal drawer title={existing ? "Task details" : "New task"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const { project, ...data } = Object.fromEntries(
            new FormData(e.target),
          );
          data.assigned ||= null;
          if (existing)
            save(
              path,
              "PATCH",
              Object.fromEntries(
                Object.entries(data).filter(
                  ([key, value]) => task[key] !== value,
                ),
              ),
              "Task updated",
              close,
            );
          else
            save(
              base + "/projects/" + project + "/tasks",
              "POST",
              { tasks: [data] },
              "Task created",
              close,
            );
        }}
      >
        <Field
          label="Title"
          name="title"
          required
          maxLength={140}
          defaultValue={task.title}
        />
        {!existing && (
          <Field
            label="Project"
            name="project"
            options={projects.map((p) => ({ value: p._id, label: p.name }))}
            defaultValue={projectId}
            required
          />
        )}
        <Field
          label="Description"
          name="description"
          rows={4}
          maxLength={1200}
          defaultValue={task.description}
        />
        <Field
          label="Assignee"
          name="assigned"
          options={[
            { value: "", label: "Unassigned" },
            ...members.map(({ user }) => ({
              value: user._id,
              label: user.name,
            })),
          ]}
          defaultValue={task.assigned || ""}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Status"
            name="status"
            options={statuses}
            defaultValue={task.status}
          />
          <Field
            label="Priority"
            name="priority"
            options={priorities}
            defaultValue={task.priority || "Medium"}
          />
        </div>
        <Field
          label="Due date"
          type="date"
          name="due"
          defaultValue={task.due}
        />
        <button className="primary" disabled={busy}>
          {existing ? "Save changes" : "Create task"}
        </button>
        {existing && (
          <button
            className="danger"
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Delete this task?"))
                save(path, "DELETE", {}, "Task deleted", close);
            }}
          >
            Delete task
          </button>
        )}
      </form>
    </Modal>
  );
}

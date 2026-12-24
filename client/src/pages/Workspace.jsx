import { Link } from "react-router-dom";
import { useState } from "react";
import {
  Plus,
  Sparkles,
  Ellipsis,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { Avatar, Field, statuses } from "../components/ui";
import ProjectMark from "../components/ProjectMark";
import { date, late } from "../components/ui";
export function Team({
  space,
  create,
  invitations,
  save,
  busy,
  admin,
  base,
  members,
}) {
  return (
    <>
      <header className="row flex-wrap">
        <h1>{space ? "Team" : "Set up your workspace"}</h1>
        <button className="primary actions" onClick={create}>
          <Plus />
          Create workspace
        </button>
      </header>
      {!space && (
        <p>
          Create a workspace to start your first project, or accept an
          invitation below.
        </p>
      )}
      {(invitations.length > 0 || !space) && (
        <section className="panel">
          <h2>Invitations</h2>
          {!invitations.length && (
            <p>
              No pending invitations. Reopen Team or refocus the window to check
              for new ones.
            </p>
          )}
          {invitations.map((i) => (
            <div className="entry row flex-wrap" key={i._id}>
              <b>
                {i.workspace.name} · {i.role}
              </b>
              {["Accept", "Decline"].map((label, index) => (
                <button
                  key={label}
                  disabled={busy}
                  onClick={() =>
                    save(
                      "/invitations/" + i._id,
                      "POST",
                      { accept: !index },
                      index ? "Invitation declined" : "Workspace joined",
                    )
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          ))}
        </section>
      )}
      {admin && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.target;
            save(
              base + "/invitations",
              "POST",
              Object.fromEntries(new FormData(form)),
              "Invitation sent",
              () => form.reset(),
            );
          }}
        >
          <h2>Invite a teammate</h2>
          <div className="row flex-wrap invite-fields">
            <Field
              type="email"
              label="Registered email address"
              name="email"
              required
            />
            <Field label="Role" name="role" options={["Member", "Admin"]} />
            <button disabled={busy} className="primary">
              Send invitation
            </button>
          </div>
        </form>
      )}
      {space && (
        <section className="panel">
          <h2>Members · {members.length}</h2>
          {members.map(({ user, role }) => (
            <div className="entry row flex-wrap" key={user._id}>
              <Avatar user={user} />
              <div>
                <b>{user.name}</b>
                <p>{user.email}</p>
              </div>
              <span className="ml-auto">{role}</span>
              {admin && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Remove " + user.name + " and unassign their tasks?",
                      )
                    )
                      save(
                        base + "/members/" + user._id,
                        "DELETE",
                        {},
                        "Member removed",
                      );
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
export function Projects({ projects, tasks, edit, admin, compact }) {
  return (
    <>
      <header className="row flex-wrap">
        {compact ? (
          <>
            <h2>Projects</h2>
            <Link to="/projects" className="row all-projects">
              View all <ArrowUpRight />
            </Link>
          </>
        ) : (
          <h1>Projects</h1>
        )}
        {admin && !compact && (
          <button className="primary actions" onClick={() => edit()}>
            <Plus />
            New project
          </button>
        )}
      </header>
      {!projects.length && (
        <p className="empty">
          {admin
            ? "Create your first project to organize tasks."
            : "Your admin can create the first project."}
        </p>
      )}
      <div className={compact ? "project-rows" : "project-grid"}>
        {(compact ? projects.slice(0, 4) : projects).map((p) => {
          const rows = tasks.filter((t) => t.project === p._id);
          const done = rows.filter((t) => t.status === "Done").length;
          const percent = rows.length
            ? Math.round((100 * done) / rows.length)
            : 0;
          return (
            <article className="project-item" key={p._id}>
              <div className="row">
                <ProjectMark name={p.name} />
                <Link className="project" to={"/projects/" + p._id}>
                  {p.name}
                </Link>
                <Link
                  aria-label={"Summary for " + p.name}
                  className="row ml-auto shrink-0 summary-link"
                  to={"/assistant?mode=summary&project=" + p._id}
                >
                  <Sparkles className="accent" />
                  <span>Summary</span>
                </Link>
                {admin && !compact && (
                  <button
                    className="icon"
                    aria-label={"Edit " + p.name}
                    onClick={() => edit(p)}
                  >
                    <Ellipsis />
                  </button>
                )}
              </div>
              {!compact && <p>{p.description}</p>}
              <div className="row completion">
                <progress max="100" value={percent} aria-label={p.name} />
                <b>{percent}%</b>
                <span>
                  {done}/{rows.length} done
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
export function Tasks({ tasks, user, open, projects }) {
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("All");
  const mine = tasks.filter(
    (t) =>
      t.assigned === user._id &&
      (status === "All" || t.status === status) &&
      t.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <header className="row flex-wrap">
        <h1>My Tasks</h1>
        {!!projects.length && (
          <button
            className="primary actions"
            onClick={() => open({ assigned: user._id })}
          >
            <Plus />
            Add task
          </button>
        )}
      </header>
      <div className="row my-5">
        <Field
          label="Search"
          type="search"
          placeholder="Find a task"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Field
          label="Status"
          options={["All", ...statuses]}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
      </div>
      {!mine.length && (
        <p className="empty">No assigned tasks match this view.</p>
      )}
      <div className="personal-list">
        {mine.map((t) => (
          <button key={t._id} onClick={() => open(t)}>
            <span
              className={"status-dot state-" + statuses.indexOf(t.status)}
            />
            <span>
              <strong>{t.title}</strong>
              <small>{projects.find((p) => p._id === t.project)?.name}</small>
            </span>
            <span className="task-state">{t.status}</span>
            <span className={"priority " + t.priority}>{t.priority}</span>
            <span className={"row " + (late(t) ? "danger" : "")}>
              <CalendarDays />
              {date(t.due)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
export function Settings({ user, save, busy }) {
  return (
    <div className="preferences">
      <h1>Profile & settings</h1>
      <div className="row identity">
        <Avatar user={user} />
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
      </div>
      {[false, true].map((change) => (
        <form
          className="panel"
          key={String(change)}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.target;
            save(
              "/profile",
              "PATCH",
              Object.fromEntries(new FormData(form)),
              change ? "Password changed" : "Profile saved",
              () => {
                if (change) form.reset();
              },
            );
          }}
        >
          {change ? (
            <>
              <h2>Change password</h2>
              <Field
                label="Current password"
                type="password"
                name="current"
                autoComplete="current-password"
                required
              />
              <Field
                label="New password"
                type="password"
                name="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </>
          ) : (
            <>
              <Field
                label="Full name"
                name="name"
                defaultValue={user.name}
                maxLength={80}
                required
              />
              <Field label="Email" value={user.email} disabled />
            </>
          )}
          <button disabled={busy} className="primary">
            {change ? "Change password" : "Save profile"}
          </button>
        </form>
      ))}
    </div>
  );
}

import { useState } from "react";
import { ArrowUpRight, Video, Copy, Plus, Unlink, Link2 } from "lucide-react";
import { Avatar, Field, Modal, date, late } from "./ui";
import { agendaFor } from "../services/agenda";
import { toast } from "../notifications";
import { api } from "../services/api";

export function meetUrl(code) {
  return "https://meet.google.com/" + encodeURIComponent(code);
}
export function Meeting({
  projects,
  google,
  createMeeting,
  projectId,
  tasks,
  members,
  user,
  admin,
  base,
  save,
  busy,
  open,
  close,
}) {
  const [selected, select] = useState(
    projectId || projects.find((p) => p.meeting)?._id || projects[0]?._id,
  );
  const project = projects.find((p) => p._id === selected);
  const meeting = project?.meeting;
  const url = meeting && meetUrl(meeting.code);
  const path = base + "/projects/" + selected + "/meeting";
  const [pending, setPending] = useState(false);
  const connected = google.data?.connected;
  const automatic = project && google.data?.configured;
  async function authorize() {
    setPending(true);
    try {
      const { url } = await api(path + "/connect", "POST");
      window.location.assign(url);
    } catch (error) {
      toast(error.message, true);
      setPending(false);
    }
  }
  async function disconnect() {
    if (
      !confirm(
        "Disconnect Google for all your workspaces? Shared links will stay available.",
      )
    )
      return;
    setPending(true);
    try {
      const { revoked } = await api("/google", "DELETE");
      await google.refetch();
      toast(
        revoked
          ? "Google disconnected"
          : "Disconnected locally. Remove Ordyn access in your Google Account too.",
        !revoked,
      );
    } catch (error) {
      toast(error.message, true);
    } finally {
      setPending(false);
    }
  }
  const agenda = agendaFor(tasks, selected);
  const person = (id) => members.find((m) => m.user._id === id)?.user;
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied to clipboard");
    } catch {
      toast("Clipboard unavailable. Select the text to copy it.", true);
    }
  }
  function share(e) {
    e.preventDefault();
    save(
      path,
      "PUT",
      { link: e.currentTarget.elements.link.value },
      "Meet link shared with the workspace",
    );
  }
  function remove() {
    if (
      confirm("Remove the link from Ordyn? The Google Meet call will continue.")
    )
      save(path, "DELETE", { meeting: meeting._id }, "Meet link removed");
  }
  function copyAgenda() {
    const lines = agenda.map(
      (t, i) =>
        i +
        1 +
        ". " +
        t.title +
        " — " +
        (person(t.assigned)?.name || "Unassigned") +
        (t.due ? " · " + t.due : ""),
    );
    copy([project.name, url, ...lines].filter(Boolean).join("\n"));
  }
  return (
    <Modal title="Project meeting" close={close}>
      <div className="meeting">
        {projects.length > 0 && (
          <Field
            label="Project"
            disabled={pending || busy}
            options={projects.map((p) => ({
              value: p._id,
              label: p.name + (p.meeting ? " · Meet ready" : ""),
            }))}
            value={selected}
            onChange={(e) => select(e.target.value)}
          />
        )}
        <section className="meet-stage">
          <div className="row">
            <Video />
            Google Meet
          </div>
          <p>
            {meeting
              ? "Shared by " +
                (person(meeting.sharedBy)?.name || "a former teammate")
              : automatic
                ? "Everyone in this workspace will see a Join button."
                : project
                  ? "One-click creation needs Google OAuth setup. You can still share a link below."
                  : "Start a call now. Create a project to share a link."}
          </p>
          {!meeting && automatic ? (
            <button
              className="button"
              disabled={pending || busy}
              onClick={connected ? () => createMeeting(selected) : authorize}
            >
              {busy
                ? "Creating…"
                : pending
                  ? "Connecting…"
                  : connected
                    ? "Create & share"
                    : "Connect Google & create"}{" "}
              <ArrowUpRight />
            </button>
          ) : (
            <a
              className="button"
              href={url || "https://meet.new/"}
              target="_blank"
              rel="noopener noreferrer"
            >
              {meeting ? "Join Google Meet" : "Start Google Meet"}
              <ArrowUpRight />
            </a>
          )}
        </section>
        {connected && (
          <button
            className="quiet"
            disabled={busy || pending}
            onClick={disconnect}
          >
            <Unlink /> Disconnect Google
          </button>
        )}
        {project &&
          (meeting ? (
            <div className="meeting-link row">
              <span>{url}</span>
              <button
                className="icon"
                aria-label="Copy meeting link"
                title="Copy meeting link"
                onClick={() => copy(url)}
              >
                <Copy />
              </button>
              {(admin || meeting.sharedBy === user._id) && (
                <button
                  className="icon"
                  aria-label="Remove meeting link"
                  title="Remove meeting link"
                  disabled={busy}
                  onClick={remove}
                >
                  <Unlink />
                </button>
              )}
            </div>
          ) : (
            !automatic &&
            !google.isPending && (
              <form key={project._id} onSubmit={share}>
                <label htmlFor="meet-link">Share with this workspace</label>
                <div className="row">
                  <input
                    id="meet-link"
                    autoComplete="off"
                    name="link"
                    required
                    maxLength={1024}
                    placeholder="Meet link or abc-defg-hij"
                  />
                  <button disabled={busy} className="primary">
                    <Link2 />
                    Share
                  </button>
                </div>
              </form>
            )
          ))}
        {project && (
          <section className="agenda">
            <div className="row">
              <h3>Quick agenda</h3>
              {agenda.length > 0 && (
                <button className="quiet ml-auto" onClick={copyAgenda}>
                  <Copy />
                  Copy agenda
                </button>
              )}
            </div>
            <p>
              {agenda.length
                ? "Up to three open tasks, starting with overdue, due today and high priority."
                : "No open tasks. Add a follow-up during the call."}
            </p>
            {agenda.map((t) => (
              <button key={t._id} className="quiet" onClick={() => open(t)}>
                <Avatar user={person(t.assigned)} />
                <span>
                  <strong>{t.title}</strong>
                  <span>
                    {person(t.assigned)?.name || "Unassigned"} · {t.priority}{" "}
                    priority
                  </span>
                </span>
                <span className={late(t) ? "danger" : ""}>{date(t.due)}</span>
              </button>
            ))}
            <button
              className="follow-up"
              onClick={() => open({ project: selected })}
            >
              <Plus />
              Add follow-up task
            </button>
          </section>
        )}
      </div>
    </Modal>
  );
}

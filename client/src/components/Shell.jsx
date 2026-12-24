import { useState } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  SquareCheckBig,
  Users,
  Sparkles,
  ChevronsUpDown,
  ChevronRight,
  Menu,
  Settings,
  LogOut,
  Layers,
  ChevronDown,
  Video,
} from "lucide-react";
import { Link } from "react-router-dom";
import ProjectMark from "./ProjectMark";
import { meetUrl } from "./Meeting";
import { Logo, Avatar } from "./ui";
const links = [
  ["Dashboard", LayoutDashboard, "dashboard"],
  ["Projects", FolderKanban, "projects"],
  ["My Tasks", SquareCheckBig, "tasks"],
  ["Team", Users, "team"],
  ["AI Assistant", Sparkles, "assistant"],
];
export function Shell({
  page,
  project,
  spaces,
  space,
  user,
  projects = [],
  members = [],
  switchSpace,
  create,
  logout,
  meet,
  shared,
  google,
  createMeeting,
  busy,
  children,
  invitations = [],
}) {
  const [menu, setMenu] = useState(false),
    [profile, setProfile] = useState(false);
  const title = links.find((l) => l[2] === page)?.[0] || "Settings";
  const room = project || (shared.length === 1 ? shared[0] : null);
  const canStart =
    project &&
    !project.meeting &&
    google.data?.configured &&
    google.data.connected;
  return (
    <div className={"shell " + (menu ? "menu" : "")}>
      <aside>
        <Logo />
        <div className="switch">
          <span>
            <Layers />
          </span>
          {space?.name || "Workspace"}
          <ChevronsUpDown className="ml-auto shrink-0" />
          <select
            aria-label="Switch workspace"
            value={space?._id || ""}
            onChange={(e) => {
              setMenu(false);
              e.target.value === "new" ? create() : switchSpace(e.target.value);
            }}
          >
            {!space && <option value="">Choose workspace</option>}
            {spaces.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
            <option value="new">+ Create workspace</option>
          </select>
        </div>
        <div className="rail-label">Workspace</div>
        <nav>
          {links.map(([label, Icon, key]) => (
            <Link
              key={key}
              onClick={() => setMenu(false)}
              to={"/" + key}
              aria-current={page === key ? "page" : undefined}
              className={page === key ? "active" : ""}
            >
              <Icon />
              {label}
              {key === "team" && !!invitations.length && (
                <small>{invitations.length}</small>
              )}
            </Link>
          ))}
        </nav>
        {projects.length > 0 && (
          <div className="shortcuts">
            <div className="rail-label">Projects</div>
            {projects.slice(0, 4).map((p) => (
              <Link
                className={project?._id === p._id ? "row current" : "row"}
                to={"/projects/" + p._id}
                key={p._id}
                onClick={() => setMenu(false)}
              >
                <ProjectMark name={p.name} />
                <span className="truncate">{p.name}</span>
              </Link>
            ))}
          </div>
        )}
        <Link
          className="rail-settings row"
          to="/settings"
          onClick={() => setMenu(false)}
        >
          <Settings />
          Settings
        </Link>
      </aside>
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="min-w-0">
        <div
          className="top row"
          onKeyDown={(e) => {
            if (e.key === "Escape") setProfile(false);
          }}
        >
          <button
            className="icon mobile"
            aria-label="Menu"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <span className="desktop">{space?.name || "Ordyn"}</span>
          <ChevronRight className="desktop" />
          <Link to={"/" + page}>{title}</Link>
          {project && (
            <>
              <ChevronRight />
              <b className="truncate">{project.name}</b>
            </>
          )}
          <div className="ml-auto row shrink-0">
            {space && (
              <div className="meet-tools row">
                {room?.meeting && (
                  <a
                    title={"Join " + room.name}
                    href={meetUrl(room.meeting.code)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="join-direct row"
                  >
                    <Video />
                    Join
                  </a>
                )}
                <button
                  disabled={canStart && busy}
                  onClick={canStart ? () => createMeeting(project._id) : meet}
                >
                  {!room?.meeting && <Video />}
                  {room?.meeting
                    ? "Agenda"
                    : canStart
                      ? "Start Meet"
                      : !project && shared.length > 1
                        ? "Join (" + shared.length + ")"
                        : "Meet"}
                </button>
              </div>
            )}
            {members.length > 1 && (
              <Link
                className="faces"
                to={"/team"}
                aria-label="Workspace members"
              >
                {members
                  .filter((m) => m.user._id !== user._id)
                  .slice(0, 4)
                  .map((m) => (
                    <Avatar key={m.user._id} user={m.user} />
                  ))}
                {members.length > 5 && (
                  <span className="avatar">+{members.length - 5}</span>
                )}
              </Link>
            )}
            <button
              className="icon profile"
              aria-label="Profile menu"
              aria-expanded={profile}
              onClick={() => setProfile(!profile)}
            >
              <Avatar user={user} />
              <ChevronDown />
            </button>
          </div>
          {profile && (
            <div className="popup" onClick={() => setProfile(false)}>
              <Link to={"/settings"} className="row">
                <Settings />
                {user.name}
              </Link>
              <button onClick={logout}>
                <LogOut />
                Sign out
              </button>
            </div>
          )}
        </div>
        <main
          className={project ? "board-page" : page}
          onClick={() => setProfile(false)}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

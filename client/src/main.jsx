import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
} from "@tanstack/react-query";
import { useState, useEffect, lazy, Suspense } from "react";
import { Toaster, toast } from "./notifications";
import { api } from "./services/api";
import Landing from "./pages/Landing";
import Privacy from "./pages/Privacy";
import GoogleCallback from "./pages/GoogleCallback";
import { Logo, Field, Modal } from "./components/ui";
import { Shell } from "./components/Shell";
import { Meeting } from "./components/Meeting";
import "./meeting.css";
import { Board } from "./components/Board";
import { ProjectForm, TaskForm } from "./components/Editors";
import { Team, Projects, Tasks, Settings } from "./pages/Workspace";
import Assistant from "./pages/Assistant";
import "@fontsource-variable/inter";
import "./style.css";
import "./landing.css";
import "./workspace.css";
import "./cover.css";
import Particles from "./components/Orbit";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const cache = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: true } },
});
function Auth({ register }) {
  const navigate = useNavigate();
  const identity = useMutation({
    mutationFn: () => api("/identity/start", "POST"),
    onSuccess: ({ url }) => window.location.assign(url),
  });
  const mutation = useMutation({
    mutationFn: (data) => api(register ? "/register" : "/login", "POST", data),
    onSuccess: () => {
      cache.clear();
      navigate("/dashboard");
    },
  });
  return (
    <div className="auth account">
      <section>
        <Logo />
        <div className="signin-art">
          <h2>Keep work moving.</h2>
          <Particles />
        </div>
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate(Object.fromEntries(new FormData(e.target)));
        }}
      >
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <Link to="/privacy" className="text-xs underline">Privacy policy</Link>
        <button
          className="google-auth"
          type="button"
          disabled={identity.isPending || mutation.isPending}
          onClick={() => identity.mutate()}
        >
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
            <path
              fill="#4285f4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.31v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.08Z"
            />
            <path
              fill="#34a853"
              d="M12 23c2.97 0 5.46-.98 7.29-2.67l-3.57-2.76c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
            />
            <path
              fill="#fbbc05"
              d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.15a11 11 0 0 0 0 9.86Z"
            />
            <path
              fill="#ea4335"
              d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.85 6.07l3.69 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
            />
          </svg>
          {register ? "Sign up with Google" : "Sign in with Google"}
        </button>
        {identity.error && <p role="alert">{identity.error.message}</p>}
        <div className="auth-divider">or use email</div>
        {register && (
          <Field
            label="Full name"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
          />
        )}
        <Field
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={8}
          required
          placeholder="At least 8 characters"
        />
        {mutation.error && <p role="alert">{mutation.error.message}</p>}
        <button className="primary" disabled={mutation.isPending}>
          {mutation.isPending
            ? "Please wait…"
            : register
              ? "Create account"
              : "Log in"}
        </button>
        <p>
          {register ? "Already registered?" : "New to Ordyn?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Log in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
function Missing() {
  return (
    <div className="auth">
      <Logo />
      <img className="lost" src="/companion.svg" alt="" />
      <h1>404 · Page not found</h1>
      <Link className="button" to="/dashboard">
        Go to dashboard
      </Link>
    </div>
  );
}
function App() {
  const { page = "projects", projectId } = useParams();
  const navigate = useNavigate();
  const [selected, select] = useState(localStorage.getItem("space"));
  const [modal, setModal] = useState(() =>
    projectId && new URLSearchParams(location.search).get("meeting") === "ready"
      ? { type: "meeting" }
      : null,
  );
  const session = useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => api("/session", "GET", {}, signal),
  });
  const { user, spaces = [], invitations = [] } = session.data || {};
  const space = spaces.find((s) => s._id === selected) || spaces[0];
  const base = "/spaces/" + space?._id;
  const key = ["workspace", user?._id, space?._id];
  const workspace = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api(base, "GET", {}, signal),
    enabled: !!space,
    refetchInterval: projectId || modal?.type === "meeting" ? 7000 : false,
    refetchIntervalInBackground: false,
  });
  const {
    tasks = [],
    projects = [],
    members = [],
    stats,
  } = workspace.data || {};
  const google = useQuery({
    queryKey: ["google", user?._id],
    queryFn: () => api("/google"),
    enabled: !!user,
    staleTime: 60000,
  });
  const watching = !!projectId || modal?.type === "meeting";
  const meetings = useQuery({
    queryKey: ["meetings", user?._id, space?._id],
    enabled: !!space && !watching,
    queryFn: ({ signal }) => api(base + "/meetings", "GET", {}, signal),
    refetchInterval: 7000,
    refetchIntervalInBackground: false,
  });
  const project = projects.find((p) => p._id === projectId);
  const shared =
    watching || !meetings.data
      ? projects.filter((p) => p.meeting)
      : meetings.data;
  const admin = members.some(
    (m) => m.user._id === user?._id && m.role === "Admin",
  );
  function close() {
    setModal(null);
    if (location.search === "?meeting=ready")
      navigate(location.pathname, { replace: true });
  }
  function switchSpace(id) {
    localStorage.setItem("space", id);
    select(id);
    close();
    navigate("/dashboard");
  }
  function leave() {
    cache.clear();
    navigate("/login", { replace: true });
  }
  useEffect(() => {
    if (workspace.error?.status === 403)
      cache.invalidateQueries({ queryKey: ["session"] });
  }, [workspace.error]);
  const mutation = useMutation({
    mutationFn: ({ path, method, data }) => api(path, method, data),
    onMutate: async ({ move }) => {
      if (!move) return;
      await cache.cancelQueries({ queryKey: key });
      const before = cache.getQueryData(key);
      cache.setQueryData(key, {
        ...before,
        tasks: before.tasks.map((t) => (t._id === move._id ? move : t)),
      });
      return before;
    },
    onError: (error, variables, before) => {
      if (before) cache.setQueryData(key, before);
      if (variables.path.endsWith("/meeting")) {
        google.refetch();
        cache.invalidateQueries({ queryKey: key });
      }
      if (error.status === 401) leave();
      else toast(error.message, true);
    },
    onSuccess: async (result, { path, message, after }) => {
      if (path === "/logout") {
        leave();
        return;
      }
      if (!path.startsWith(base + "/") || path.includes("/members/"))
        await cache.invalidateQueries({ queryKey: ["session"] });
      await cache.invalidateQueries({ queryKey: key });
      if (path.endsWith("/meeting"))
        cache.invalidateQueries({ queryKey: ["meetings"] });
      if (message) toast(message);
      after?.(result);
    },
  });
  function save(path, method, data, message, after, move) {
    if (mutation.isPending)
      return toast("Wait for the current change to finish.", true);
    mutation.mutate({ path, method, data, message, after, move });
  }
  if (
    ![
      "dashboard",
      "tasks",
      "projects",
      "team",
      "settings",
      "assistant",
    ].includes(page)
  )
    return <Missing />;
  if ([session, workspace].some((q) => q.error?.status === 401))
    return <Navigate to="/login" replace />;
  if (session.isLoading || workspace.isLoading)
    return (
      <p className="loading" role="status">
        Loading workspace…
      </p>
    );
  if (session.error || workspace.error)
    return (
      <div className="auth">
        <p role="alert">{(session.error || workspace.error).message}</p>
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    );
  const create = () => setModal({ type: "workspace" });
  const open = (task) => setModal({ type: "task", task });
  const edit = (p) => setModal({ type: "project", project: p });
  function createMeeting(target) {
    setModal({ type: "meeting", project: target });
    save(
      base + "/projects/" + target + "/meeting",
      "POST",
      {},
      "Google Meet created and shared",
    );
  }
  const ctx = {
    user,
    space,
    tasks,
    projects,
    members,
    stats,
    admin,
    base,
    save,
    close,
    open,
    edit,
    create,
    invitations,
    busy: mutation.isPending,
    google,
    createMeeting,
  };
  let content;
  if (page === "settings") content = <Settings {...ctx} />;
  else if (page === "team" || !space) content = <Team {...ctx} />;
  else if (page === "dashboard") content = <Dashboard {...ctx} />;
  else if (page === "assistant") content = <Assistant key={base} {...ctx} />;
  else if (page === "tasks") content = <Tasks {...ctx} />;
  else if (!projectId) content = <Projects {...ctx} />;
  else if (!project) content = <Missing />;
  else
    content = (
      <Board
        key={projectId}
        project={project}
        members={members}
        tasks={tasks.filter((t) => t.project === projectId)}
        open={open}
        edit={admin ? () => edit(project) : null}
        ai={() => navigate("/assistant?project=" + projectId)}
        move={(t, status) =>
          save(base + "/tasks/" + t._id, "PATCH", { status }, null, null, {
            ...t,
            status,
          })
        }
      />
    );
  return (
    <Shell
      {...ctx}
      shared={shared}
      meet={() => {
        workspace.refetch();
        setModal({ type: "meeting", project: projectId || shared[0]?._id });
      }}
      {...{ page, spaces, project, switchSpace }}
      logout={() => save("/logout", "POST", {})}
    >
      <Suspense fallback="Loading…">{content}</Suspense>
      {modal?.type === "meeting" && (
        <Meeting key={base} {...ctx} projectId={modal.project || projectId} />
      )}
      {modal?.type === "workspace" && (
        <Modal title="Create workspace" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(
                "/spaces",
                "POST",
                { name: e.target.elements.workspace.value },
                "Workspace created",
                (s) => switchSpace(s._id),
              );
            }}
          >
            <Field
              label="Workspace name"
              name="workspace"
              required
              maxLength={80}
            />
            <button className="primary" disabled={ctx.busy}>
              Create workspace
            </button>
          </form>
        </Modal>
      )}
      {modal?.type === "project" && (
        <ProjectForm {...ctx} project={modal.project} />
      )}
      {modal?.type === "task" && (
        <TaskForm
          {...ctx}
          projectId={modal.task.project || projectId}
          task={modal.task}
        />
      )}
    </Shell>
  );
}
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={cache}>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/google/callback" element={<GoogleCallback />} />
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route path="/projects/:projectId" element={<App />} />
        <Route path="/:page" element={<App />} />
        <Route path="*" element={<Missing />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  </QueryClientProvider>,
);

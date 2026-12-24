import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  ArrowLeftRight,
} from "lucide-react";
import { Logo, statuses, priorities, Modal } from "../components/ui";
import Handoff from "../components/Handoff";
import { dayFromNow } from "../services/coverage";

import { Board } from "../components/Board";
const members = ["Keshav", "James Lee", "Elena Park", "Noah Finn"].map(
  (name, i) => ({ user: { name, _id: String(i) } }),
);
const project = { _id: "demo", name: "Website Redesign" };
const samples = [
  [
    "Audit existing pages",
    "Identify outdated content and broken links across the site.",
  ],
  ["Design homepage", "Explore layout options for the new homepage."],
  ["Define brand guidelines", "Finalize color palette and typography."],
  ["Plan user interviews", "Prepare questions for the research team."],
  ["Build navigation", "Implement the responsive header."],
  ["Review analytics", "Map the highest traffic pages."],
].map(([title, description], i) => ({
  _id: String(i),
  title,
  description,
  status: statuses[i % 3],
  priority: priorities[i % 3],
  project: project._id,
  due: dayFromNow([1, 3, 1, 5, 3, 0][i]),
  assigned: ["0", "0", "2", "0", "1", "3"][i],
}));
function Preview({ tasks, setTasks, reset }) {
  const [task, setTask] = useState(null);
  return (
    <figure id="preview">
      <div className="preview">
        <div className="demo-title row">
          <h3>{project.name}</h3>
          <span aria-live="polite">
            {tasks.filter((t) => t.status === "Done").length} of {tasks.length}{" "}
            done
          </span>
          <button onClick={reset}>Reset</button>
        </div>
        <Board
          preview
          {...{ project, tasks, members }}
          open={setTask}
          move={(task, status) =>
            setTasks(tasks.map((t) => (t === task ? { ...t, status } : t)))
          }
        />
      </div>
      <figcaption>Sample project · Changes reset when you reload</figcaption>
      {task && (
        <Modal title={task.title} close={() => setTask(null)}>
          <p>{task.description}</p>
          <div className="row flex-wrap mt-5">
            {statuses.map((status) => (
              <button
                key={status}
                disabled={task.status === status}
                onClick={() => {
                  setTasks(
                    tasks.map((t) => (t === task ? { ...t, status } : t)),
                  );
                  setTask(null);
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </figure>
  );
}

export default function Landing() {
  const [tasks, setTasks] = useState(samples);
  const [who, setWho] = useState(members[0].user.name);
  const [version, setVersion] = useState(0);
  function reset() {
    setWho(members[0].user.name);
    setTasks(samples);
    setVersion((v) => v + 1);
  }
  function demoSave(path, method, data, message, after) {
    const id = path.split("/").pop();
    setTasks((rows) => rows.map((t) => (t._id === id ? { ...t, ...data } : t)));
    after();
  }
  return (
    <div className="landing">
      <section className="horizon">
        <picture aria-hidden="true">
          <source media="(max-width: 700px)" srcSet="/horizon-small.webp" />
          <img
            src="/horizon.webp"
            fetchPriority="high"
            alt=""
            width="1672"
            height="940"
          />
        </picture>
        <div className="coordinates" aria-hidden="true">
          <i />
          <i />
        </div>
        <nav className="flight" aria-label="Main navigation">
          <Link to="/" aria-label="Ordyn home">
            <img src="/ordyn.svg" alt="" />
          </Link>
          <div aria-hidden="true" />
          <a href="#handoff">
            <small>001</small>Handoff
          </a>
          <a href="#product">
            <small>002</small>Board
          </a>
          <Link to="/login">
            <small>003</small>Sign in
          </Link>
          <Link to="/register">
            <small>004</small>Get started <ArrowUpRight />
          </Link>
        </nav>
        <div className="pitch">
          <h1>
            <span className="sr-only">Ordyn</span>
            <svg
              viewBox="0 0 536 56"
              fill="none"
              stroke="currentColor"
              strokeWidth="7"
              aria-hidden="true"
            >
              <path d="M4 4H84V52H4Z M117 55V4H195V29H117 M165 29L196 53 M228 4H290L307 20V36L290 52H228Z M336 2L375 30L414 2 M375 30V56 M449 55V4H454L526 52H532V1" />
            </svg>
          </h1>
          <p>Plan projects, hand off tasks and meet your team in one place.</p>
          <a href="#handoff">
            Try the demo <ArrowDown />
          </a>
        </div>
        <div className="flight-foot">
          <span>Ordyn &nbsp; // &nbsp; Team workspace</span>
          <a href="#product">
            Explore the board <ArrowDown />
          </a>
        </div>
      </section>
      <section id="handoff" className="chapter">
        {" "}
        <div className="chapter-intro">
          <span>001 / Handoff</span>
          <h2>
            Who can step in
            <br />
            for {who}?
          </h2>
          <p>
            Pick a date. Ordyn checks deadlines across projects and suggests
            teammates with fewer clashes. Adjust the plan, then approve each
            handoff.
          </p>
          <a href="#product">
            See changes on the board <ArrowDown />
          </a>
        </div>
        <div className="lab">
          <div className="lab-title">
            <ArrowLeftRight />
            Handoff <small>Interactive demo</small>
          </div>
          <Handoff
            key={version}
            user={members[0].user}
            members={members}
            projects={[project]}
            tasks={tasks}
            save={demoSave}
            onPerson={setWho}
            reset={reset}
          />
        </div>
      </section>
      <section id="product">
        <div className="center-title">
          <span>002 / Team board</span>
          <h2>One board. Clear owners.</h2>
          <p>
            Drag a task or open it to update its status. Every change updates
            the handoff above.
          </p>
        </div>
        <Preview reset={reset} tasks={tasks} setTasks={setTasks} />
      </section>
      <section id="assistant" className="center-title">
        <span>003 / AI planning</span>
        <h2>Start with a brief.</h2>
        <p>
          Turn an idea into editable tasks, summarize progress and review
          priority suggestions. You choose what to save.
        </p>
        <Link className="start" to="/register">
          Create your workspace <ArrowRight />
        </Link>
      </section>
      <section className="center-title">
        <span>004 / Google Meet</span>
        <h2>Meet on the board.</h2>
        <p>
          Ordyn uses your Google name, verified email and account ID to sign you in.
          You can also register with email and password. Connect Google Meet
          separately to let Ordyn create a meeting and share its link with your
          workspace. You can disconnect Google from the meeting panel anytime.
        </p>
      </section>
      <footer className="row">
        <Logo />
        <Link className="ml-auto" to="/privacy">
          Privacy policy
        </Link>
        <Link to="/login">Sign in</Link>
      </footer>
    </div>
  );
}

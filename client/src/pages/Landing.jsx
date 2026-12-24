import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  ArrowLeftRight,
  Columns3,
  Sparkles,
} from "lucide-react";
import { Logo, statuses, priorities, Modal } from "../components/ui";
import CoverPlan from "../components/CoverPlan";
import { dayFromNow } from "../services/coverage";
import Particles from "../components/Orbit";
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
      <nav className="island">
        <Logo />
        <div className="row">
          <a href="#cover">Cover Plan</a>
          <a className="board-link" href="#product">
            Board
          </a>
          <Link to="/login">Sign in</Link>
        </div>
        <Link className="start" to="/register">
          Get started <ArrowUpRight />
        </Link>
      </nav>
      <section className="intro">
        <Particles />
        <div className="pitch">
          <h1>
            Keep work moving
            <br />
            when someone’s
            <br />
            away.
          </h1>
          <p>
            Plan projects together. When a teammate steps away,
            <br className="wide-break" /> see what’s due and who can take it on.
          </p>
          <a href="#cover" className="start">
            Try Cover Plan <ArrowRight />
          </a>
        </div>
        <div className="strip">
          <a href="#cover">
            <ArrowLeftRight />
            Cover Plan
          </a>
          <a href="#product">
            <Columns3 />
            Team boards
          </a>
          <a href="#assistant">
            <Sparkles />
            AI planning
          </a>
        </div>
      </section>
      <section id="cover" className="chapter">
        <div className="chapter-intro">
          <span>01 / Cover Plan</span>
          <h2>
            Who can cover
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
            Cover Plan <small>Interactive demo</small>
          </div>
          <CoverPlan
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
          <span>02 / Team board</span>
          <h2>One board. Clear owners.</h2>
          <p>
            Drag a task or open it to update its status. Every change updates
            the cover plan above.
          </p>
        </div>
        <Preview reset={reset} tasks={tasks} setTasks={setTasks} />
      </section>
      <section id="assistant" className="center-title">
        <span>03 / AI planning</span>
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
        <span>04 / Google Meet</span>
        <h2>Meet on the board.</h2>
        <p>Sign in with Google or email to organize projects and assign tasks.
        Connect Google Meet separately to create a call from a project.
        Your workspace gets a Join button and a short agenda from open tasks.</p>
      </section>
      <footer className="row">
        <Logo />
        <Link className="ml-auto" to="/privacy">Privacy policy</Link>
        <Link to="/login">
          Sign in
        </Link>
      </footer>
    </div>
  );
}

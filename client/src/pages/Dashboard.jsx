import CoverPlan from "../components/CoverPlan";
import { Modal } from "../components/ui";
import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { PieChart, Pie, Cell } from "recharts";
import { Plus, CalendarDays, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Projects } from "./Workspace";
import { date, statuses, late } from "../components/ui";
export default function Dashboard(ctx) {
  const { stats, tasks, projects, open, admin, edit, user } = ctx;
  const [cover, setCover] = useState(false);
  const upcoming = tasks
    .filter((t) => t.status !== "Done" && t.due)
    .sort((a, b) => a.due.localeCompare(b.due));
  const data = statuses.map((name) => ({
    name,
    value: tasks.filter((t) => t.status === name).length,
  }));
  const colors = ["#adb3be", "#5275ac", "#389475"];
  return (
    <>
      <section className="welcome">
        <div className="today">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
        <h1>
          Welcome back, <em>{user.name.split(" ")[0]}.</em>
        </h1>
        <p>
          {tasks.length
            ? stats.pending
              ? stats.pending +
                " open " +
                (stats.pending === 1 ? "task" : "tasks") +
                " across " +
                projects.length +
                (projects.length === 1 ? " project." : " projects.")
              : "All caught up. Every task is complete."
            : projects.length
              ? "Open a project to add your first task."
              : admin
                ? "Start by creating your first project."
                : "Your team’s projects will appear here."}
        </p>
        <div className="cover-actions row flex-wrap">
          <button className="primary" onClick={() => setCover(true)}>
            <ArrowLeftRight />
            Cover Plan
          </button>
          {admin ? (
            <button className="primary" onClick={() => edit()}>
              <Plus />
              New project
            </button>
          ) : (
            <Link className="button primary" to="/projects">
              View projects <ArrowUpRight />
            </Link>
          )}
        </div>{" "}
        <img src="/companion.svg" alt="" />
      </section>
      {cover && (
        <Modal title="Cover Plan" close={() => setCover(false)}>
          <CoverPlan {...ctx} />
        </Modal>
      )}{" "}
      <div className="overview">
        <section className="project-summary">
          <Projects {...ctx} compact />
        </section>
        {projects.length > 0 && (
          <>
            <section className="deadlines">
              <h2>Deadlines</h2>
              {!upcoming.length && <p>No open tasks with deadlines.</p>}
              {upcoming.slice(0, 5).map((t) => (
                <button
                  key={t._id}
                  className="quiet w-full"
                  onClick={() => open(t)}
                >
                  <CalendarDays />
                  <span className="truncate">{t.title}</span>
                  <span
                    className={"ml-auto shrink-0 " + (late(t) ? "danger" : "")}
                  >
                    {late(t) ? "Overdue · " : ""}
                    {date(t.due)}
                  </span>
                </button>
              ))}
            </section>
          </>
        )}
      </div>
      {projects.length > 0 && (
        <>
          {" "}
          <details className="insights">
            <summary>Workspace analytics · {stats.percent}% complete</summary>
            <div className="metrics">
              {Object.entries({
                Projects: projects.length,
                Tasks: stats.total,
                Completed: stats.done,
                Pending: stats.pending,
                Overdue: stats.overdue,
              }).map(([label, value]) => (
                <div key={label}>
                  <p>{label}</p>
                  <h2>{value}</h2>
                </div>
              ))}
            </div>
            <div className="analytics">
              <section className="panel">
                <h2>Task status</h2>
                <div className="row flex-wrap justify-around">
                  <div className="relative">
                    <PieChart width={168} height={168}>
                      <Pie
                        data={stats.total ? data : [{ value: 1 }]}
                        dataKey="value"
                        innerRadius={56}
                        outerRadius={74}
                        isAnimationActive={false}
                      >
                        {data.map((d, i) => (
                          <Cell
                            key={d.name}
                            fill={stats.total ? colors[i] : "#eee"}
                          />
                        ))}
                      </Pie>
                    </PieChart>
                    <b className="absolute inset-0 grid place-items-center text-xl">
                      {stats.percent}%
                    </b>
                  </div>
                  <div>
                    {data.map((d, i) => (
                      <p key={d.name}>
                        <span style={{ color: colors[i] }}>● </span>
                        {d.name} · {d.value}
                      </p>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </details>
        </>
      )}
    </>
  );
}

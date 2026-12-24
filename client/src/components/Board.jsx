import ProjectMark from "./ProjectMark";
import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  DragOverlay,
  pointerWithin,
} from "@dnd-kit/core";
import {
  CalendarDays,
  Plus,
  Circle,
  CircleDashed,
  CircleCheck,
  SlidersHorizontal,
  Columns3,
  List,
  Search,
  Ellipsis,
  Sparkles,
  Flag,
} from "lucide-react";
import { priorities, statuses, Avatar, date, late, Field } from "./ui";
export function Card({ task, user, open, preview }) {
  return (
    <button className="task" onClick={() => open(task)}>
      <div className="row">
        <span className={"priority " + task.priority}>
          <Flag fill="currentColor" />
          {task.priority}
        </span>
        <Ellipsis className="ml-auto text-zinc-500" />
      </div>
      <strong>{task.title}</strong>
      {task.description && <p className="line-clamp-2">{task.description}</p>}
      <div className="row mt-4 task-foot">
        <span
          className={"deadline " + (!preview && late(task) ? "danger" : "")}
        >
          <CalendarDays />
          {date(task.due)}
        </span>
        <span className="ml-auto">
          <Avatar user={user} />
        </span>
      </div>
    </button>
  );
}
function Draggable(props) {
  const drag = useDraggable({ id: props.task._id });
  return (
    <div
      ref={drag.setNodeRef}
      {...drag.listeners}
      className={drag.isDragging ? "opacity-30" : ""}
    >
      <Card {...props} />
    </div>
  );
}
function Column({ status, index, tasks, add, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const Icon = [Circle, CircleDashed, CircleCheck][index];
  return (
    <section ref={setNodeRef} className={"column " + (isOver ? "over" : "")}>
      <div className="row">
        <Icon className={"status s" + index} />
        <b>{status}</b>
        <small>{tasks.length}</small>
        {add && (
          <button
            className="icon ml-auto"
            aria-label={"Add to " + status}
            onClick={() => add({ status })}
          >
            <Plus />
          </button>
        )}
      </div>
      {children}
      {add && !tasks.length && (
        <button className="empty w-full" onClick={() => add({ status })}>
          + Add task
        </button>
      )}
    </section>
  );
}
export function Board({
  project,
  tasks,
  members,
  open,
  move,
  ai,
  edit,
  preview,
}) {
  const [list, setList] = useState(false),
    [filter, setFilter] = useState(false),
    [query, setQuery] = useState(""),
    [priority, setPriority] = useState("All"),
    [member, setMember] = useState(""),
    [drag, setDrag] = useState(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const visible = tasks.filter(
    (t) =>
      (priority === "All" || priority === t.priority) &&
      (!member || t.assigned === member) &&
      (t.title + " " + t.description)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const props = (task) => ({
    task,
    user: members.find((m) => m.user._id === task.assigned)?.user,
    open,
    preview,
  });
  return (
    <>
      {!preview && (
        <>
          <header className="row flex-wrap">
            <div className="board-title row">
              <ProjectMark name={project.name} />
              <h1>{project.name}</h1>
            </div>
            {edit && (
              <button
                className="icon"
                aria-label="Project settings"
                onClick={edit}
              >
                <Ellipsis />
              </button>
            )}
            <div className="row actions">
              <button onClick={ai}>
                <Sparkles className="accent" />
                AI Assistant
              </button>
              <button className="primary" onClick={() => open({})}>
                <Plus />
                Add task
              </button>
            </div>
          </header>
          {project.description && (
            <p className="board-description">{project.description}</p>
          )}
          <div className="toolbar row">
            <button
              className={!list ? "selected" : ""}
              onClick={() => setList(false)}
            >
              <Columns3 />
              Board
            </button>
            <button
              className={list ? "selected" : ""}
              onClick={() => setList(true)}
            >
              <List />
              List
            </button>
            <div className="ml-auto row">
              <label className="search">
                <Search />
                <input
                  type="search"
                  aria-label="Search tasks"
                  placeholder="Search tasks"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button aria-expanded={filter} onClick={() => setFilter(!filter)}>
                <SlidersHorizontal />
                Filter{priority !== "All" || member ? " •" : ""}
              </button>
            </div>
          </div>
        </>
      )}
      {filter && (
        <div className="row mb-4">
          <Field
            label="Priority"
            options={["All", ...priorities]}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          />
          <Field
            label="Assignee"
            options={[
              { value: "", label: "Everyone" },
              ...members.map(({ user }) => ({
                value: user._id,
                label: user.name,
              })),
            ]}
            value={member}
            onChange={(e) => setMember(e.target.value)}
          />
        </div>
      )}
      {list ? (
        <div className="tasklist">
          {visible.map((t) => (
            <div key={t._id}>
              <b>{t.status}</b>
              <Card {...props(t)} />
            </div>
          ))}
          {!visible.length && <p>No matching tasks.</p>}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={({ active }) =>
            setDrag(tasks.find((t) => t._id === active.id))
          }
          onDragCancel={() => setDrag(null)}
          onDragEnd={({ over }) => {
            if (over && drag && drag.status !== over.id) move(drag, over.id);
            setDrag(null);
          }}
        >
          <div className="board">
            {statuses.map((status, i) => {
              const rows = visible.filter((t) => t.status === status);
              return (
                <Column
                  key={status}
                  index={i}
                  status={status}
                  tasks={rows}
                  add={preview ? null : open}
                >
                  {rows.map((t) => (
                    <Draggable key={t._id} {...props(t)} />
                  ))}
                </Column>
              );
            })}
          </div>
          <DragOverlay>{drag && <Card {...props(drag)} />}</DragOverlay>
        </DndContext>
      )}
    </>
  );
}

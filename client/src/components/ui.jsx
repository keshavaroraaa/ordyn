import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
export function Logo() {
  return (
    <Link className="logo" to="/">
      <img src="/ordyn.svg" alt="" />
      Ordyn
    </Link>
  );
}
export function Avatar({ user }) {
  const name = user?.name || "Unassigned";
  return (
    <span
      className="avatar"
      title={name}
      aria-label={name}
      style={{
        background: ["#f9d4be", "#dbddf6", "#c9e7df", "#f5dfab", "#e0e4ec"][
          name.charCodeAt(0) % 5
        ],
      }}
    >
      {user
        ? name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")
            .toUpperCase()
        : "–"}
    </span>
  );
}
export function Modal({ title, close, children, drawer }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={drawer ? "drawer" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="p-6">
        <div className="row mb-6">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon ml-auto" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Field({ label, options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          {options.map((o) => (
            <option key={o.value ?? o} value={o.value ?? o}>
              {o.label ?? o}
            </option>
          ))}
        </select>
      ) : props.rows ? (
        <textarea {...props} />
      ) : (
        <input {...props} />
      )}
    </label>
  );
}
export const statuses = ["To Do", "In Progress", "Done"];
export const priorities = ["High", "Medium", "Low"];
export function date(value) {
  return value
    ? new Date(value + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : "No date";
}
export function late(task) {
  return (
    task.status !== "Done" &&
    task.due &&
    task.due < new Date().toISOString().slice(0, 10)
  );
}

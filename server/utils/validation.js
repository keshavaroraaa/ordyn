import { z } from "zod";
export function check(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
export const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");
export const name = z.string().trim().min(1).max(80);
export const email = z.string().trim().toLowerCase().max(254).email();
export const password = z
  .string()
  .min(8)
  .refine(
    (value) => Buffer.byteLength(value) <= 72,
    "Use at most 72 password bytes",
  );
export const project = z.object({
  name,
  description: z.string().trim().max(2000).default(""),
});
export const priority = z.enum(["Low", "Medium", "High"]);
export const draft = z.object({
  title: z.string().trim().min(1).max(140),
  description: z.string().trim().max(1200),
  priority,
});
export const task = draft.extend({
  assigned: id.nullable(),
  status: z.enum(["To Do", "In Progress", "Done"]),
  due: z.union([z.iso.date(), z.literal("")]),
});
export function metrics(tasks) {
  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status !== "Done");
  const done = tasks.length - open.length;
  return {
    total: tasks.length,
    done,
    pending: open.length,
    overdue: open.filter((t) => t.due && t.due < today).length,
    percent: tasks.length ? Math.round((100 * done) / tasks.length) : 0,
  };
}

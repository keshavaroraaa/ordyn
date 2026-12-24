import mongoose from "mongoose";
import { z } from "zod";
import { Workspace, Invitation, User, Project, Task } from "../models/index.js";
import {
  check,
  email,
  id,
  name,
  metrics,
  project,
  task,
} from "../utils/validation.js";
export async function createWorkspace({ user, body }, res) {
  res
    .status(201)
    .json(
      await Workspace.create({
        name: name.parse(body?.name),
        members: [{ user: user.id, role: "Admin" }],
      }),
    );
}
export async function respond({ params, user, body }, res) {
  await mongoose.connection.transaction(async (session) => {
    const invite = await Invitation.findOneAndDelete(
      { _id: id.parse(params.invite), user: user.id },
      { session },
    );
    check(invite, 404, "Invitation unavailable.");
    if (z.boolean().parse(body?.accept))
      await Workspace.updateOne(
        { _id: invite.workspace, "members.user": { $ne: user._id } },
        { $push: { members: { user: user.id, role: invite.role } } },
        { session },
      );
  });
  res.sendStatus(204);
}
export async function access(req, session) {
  const space = await Workspace.findOne({
    _id: id.parse(req.params.space),
    "members.user": req.user.id,
  }).session(session || null);
  check(space, 403, "Workspace access denied.");
  return space;
}
export async function overview(req, res) {
  const space = await access(req);
  await space.populate("members.user", "name email");
  const filter = { workspace: space.id };
  const projects = await Project.find(filter).sort({ createdAt: -1 }).lean();
  const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ members: space.members, projects, tasks, stats: metrics(tasks) });
}
// Serialize competing edits in one workspace so assignment and deletion checks stay valid.
export function write(action, admin = false) {
  return async (req, res) => {
    const result = await mongoose.connection.transaction(async (session) => {
      const space = await access(req, session);
      if (admin)
        check(
          space.members.some(
            (m) => m.user.equals(req.user._id) && m.role === "Admin",
          ),
          403,
          "Admin access required.",
        );
      space.revision++;
      await space.save({ session });
      return action({
        session,
        space,
        user: req.user,
        body: req.body || {},
        params: req.params,
      });
    });
    res.json(result || { ok: true });
  };
}
export async function invite({ space, body, session }) {
  const user = await User.findOne({ email: email.parse(body.email) }).session(
    session,
  );
  check(user, 404, "Ask this person to register first.");
  check(
    !space.members.some((m) => m.user.equals(user._id)),
    409,
    "Already a member.",
  );
  const role = z.enum(["Admin", "Member"]).parse(body.role);
  await Invitation.create(
    [
      {
        user: user.id,
        workspace: space.id,
        role,
        key: space.id + ":" + user.id,
      },
    ],
    { session },
  );
}
export async function remove({ space, params, session }) {
  const target = id.parse(params.member);
  space.members = space.members.filter((m) => !m.user.equals(target));
  check(
    space.members.some((m) => m.role === "Admin"),
    409,
    "Keep at least one admin.",
  );
  await space.save({ session });
  await Task.updateMany(
    { workspace: space.id, assigned: target },
    { assigned: null },
    { session },
  );
}
export async function saveProject({ space, params, session, user, body }) {
  const data = project.parse(body);
  if (!params.project)
    return (
      await Project.create(
        [{ ...data, createdBy: user.id, workspace: space.id }],
        { session },
      )
    )[0];
  const updated = await Project.findOneAndUpdate(
    { _id: id.parse(params.project), workspace: space.id },
    data,
    { new: true, session },
  );
  check(updated, 404, "Project unavailable.");
  return updated;
}
export async function deleteProject({ params, space, session }) {
  const project = id.parse(params.project);
  const deleted = await Project.findOneAndDelete(
    { _id: project, workspace: space.id },
    { session },
  );
  check(deleted, 404, "Project unavailable.");
  await Task.deleteMany({ project, workspace: space.id }, { session });
}
export async function saveTasks({ space, params, session, user, body }) {
  function verify(data) {
    check(
      !data.assigned || space.members.some((m) => m.user.equals(data.assigned)),
      400,
      "Choose a workspace member.",
    );
    return data;
  }
  if (params.task) {
    const data = verify(task.partial().strict().parse(body));
    const updated = await Task.findOneAndUpdate(
      { _id: id.parse(params.task), workspace: space.id },
      data,
      { new: true, session },
    );
    check(updated, 404, "Task unavailable.");
    return updated;
  }
  const project = id.parse(params.project);
  check(
    await Project.exists({ _id: project, workspace: space.id }).session(
      session,
    ),
    404,
    "Project unavailable.",
  );
  const rows = z.array(task).min(1).max(8).parse(body.tasks);
  return Task.insertMany(
    rows.map((row) => ({
      ...verify(row),
      workspace: space.id,
      createdBy: user.id,
      project,
    })),
    { session },
  );
}
export async function deleteTask({ params, space, session }) {
  check(
    await Task.findOneAndDelete(
      { _id: id.parse(params.task), workspace: space.id },
      { session },
    ),
    404,
    "Task unavailable.",
  );
}

import bcrypt from "bcrypt";
import { z } from "zod";
import { User, Invitation, Workspace } from "../models/index.js";
import { check, email, password, name } from "../utils/validation.js";
import { limit, issue, cookies } from "../middleware/security.js";
export async function signIn(req, res) {
  const ip = process.env.VERCEL
    ? req.get("x-vercel-forwarded-for") || req.ip
    : req.ip;
  await limit("auth:" + ip, 30, 15);
  const data = z.object({ email, password }).parse(req.body);
  let user;
  if (req.path === "/register") {
    user = await User.create({
      ...data,
      name: name.parse(req.body.name),
      password: await bcrypt.hash(data.password, 12),
    });
    res.status(201);
  } else {
    user = await User.findOne({ email: data.email });
    check(
      user && (await bcrypt.compare(data.password, user.password)),
      401,
      "Incorrect email or password.",
    );
  }
  issue(res, user);
  res.json({ ok: true });
}
export async function profile({ user, body }, res) {
  if (body?.password !== undefined) {
    await limit("password:" + user.id, 8, 15);
    check(
      await bcrypt.compare(password.parse(body.current), user.password),
      400,
      "Incorrect current password.",
    );
    user.password = await bcrypt.hash(password.parse(body.password), 12);
    user.version++;
  }
  if (body?.name !== undefined) user.name = name.parse(body.name);
  await user.save();
  issue(res, user);
  res.json({ ok: true });
}
export async function logout({ user }, res) {
  await User.updateOne({ _id: user.id }, { $inc: { version: 1 } });
  res.clearCookie("session", cookies).sendStatus(204);
}
export async function session({ user }, res) {
  const spaces = await Workspace.find({ "members.user": user.id }).select(
    "name",
  );
  const invitations = await Invitation.find({ user: user.id }).populate(
    "workspace",
    "name",
  );
  res.json({
    user: { _id: user.id, name: user.name, email: user.email },
    spaces,
    invitations,
  });
}

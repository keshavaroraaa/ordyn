import { randomBytes, createHash } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { cookies, limit } from "../middleware/security.js";
import { check, id } from "../utils/validation.js";
import { Project, Workspace } from "../models/index.js";
import { GoogleGrant, GoogleRequest, MeetingLock } from "../models/google.js";
import {
  configured,
  consentUrl,
  connectGoogle,
  disconnectGoogle,
  createSpace,
} from "../services/google.js";
import { access } from "../controllers/workspaces.js";
import { shareMeeting } from "../controllers/meetings.js";

const router = Router();
const random = () => randomBytes(32).toString("base64url");
const nonce = z.string().regex(/^[\w-]{43}$/);
const requestKey = (state, browser) =>
  createHash("sha256")
    .update(state + "." + browser)
    .digest("hex");
const path = "/spaces/:space/projects/:project/meeting";

async function available(req, res, next) {
  const space = await access(req);
  const project = await Project.findOne({
    _id: id.parse(req.params.project),
    workspace: space.id,
  }).lean();
  check(project, 404, "Project unavailable.");
  check(
    !project.meeting,
    409,
    "A meeting is already shared. Use Join instead.",
  );
  next();
}
router.get("/google", async ({ user }, res) => {
  res.json({
    configured: configured(),
    connected: !!(await GoogleGrant.exists({ _id: user.id })),
  });
});
router.post(path + "/connect", available, async ({ params, user }, res) => {
  await limit("consent:" + user.id, 12, 10);
  const state = random(),
    browser = random(),
    verifier = random();
  const url = consentUrl(state, verifier, res.locals.googleRedirect);
  await GoogleRequest.create({
    _id: requestKey(state, browser),
    user: user.id,
    version: user.version,
    project: params.project,
    space: params.space,
    verifier,
    expires: new Date(Date.now() + 600000),
  });
  res
    .cookie("google_flow", browser, { ...cookies, maxAge: 600000 })
    .json({ url });
});

// The callback page posts from our own origin, so the session stays SameSite=Strict.
router.post("/google/complete", async ({ user, body, cookies: jar }, res) => {
  const { state, code } = z
    .object({ state: nonce, code: z.string().min(1).max(4096) })
    .parse(body);
  check(
    nonce.safeParse(jar.google_flow).success,
    400,
    "Google session expired. Start again.",
  );
  const request = await GoogleRequest.findOneAndDelete({
    _id: requestKey(state, jar.google_flow),
    user: user.id,
    version: user.version,
    expires: { $gt: new Date() },
  });
  check(request, 400, "Invalid or expired Google authorization. Start again.");
  res.clearCookie("google_flow", cookies);
  await connectGoogle(
    user.id,
    code,
    request.verifier,
    res.locals.googleRedirect,
  );
  res.json({ space: request.space, project: request.project });
});
router.delete("/google", async ({ user }, res) => {
  await GoogleRequest.deleteMany({ user: user.id });
  res.clearCookie("google_flow", cookies);
  res.json({ revoked: await disconnectGoogle(user.id) });
});

router.post(path, available, async (req, res) => {
  const { user, params } = req;
  await limit("meet:" + user.id, 15, 10);
  const owner = random();
  const lock = { _id: params.project };
  await MeetingLock.deleteOne({ ...lock, expires: { $lt: new Date() } });
  try {
    await MeetingLock.create({
      ...lock,
      owner,
      expires: new Date(Date.now() + 60000),
    });
  } catch (error) {
    check(
      error.code !== 11000,
      409,
      "A teammate is already creating a meeting.",
    );
    throw error;
  }
  try {
    check(
      await Project.exists({ ...lock, workspace: params.space, meeting: null }),
      409,
      "A meeting is already shared.",
    );
    // External requests must stay outside retriable MongoDB transactions.
    const code = await createSpace(user.id);
    const meeting = await mongoose.connection.transaction(async (session) => {
      const space = await Workspace.findOneAndUpdate(
        { _id: params.space, "members.user": user.id },
        { $inc: { revision: 1 } },
        { session },
      );
      check(space, 403, "Workspace access denied.");
      return shareMeeting({
        space,
        session,
        params,
        user,
        body: { link: code },
      });
    });
    res.status(201).json(meeting);
  } finally {
    await MeetingLock.deleteOne({ ...lock, owner });
  }
});

router.get("/spaces/:space/meetings", async (req, res) => {
  const space = await access(req);
  res.json(
    await Project.find({
      workspace: space.id,
      "meeting.code": { $exists: true },
    })
      .select("name meeting")
      .sort({ updatedAt: -1 })
      .lean(),
  );
});
export default router;

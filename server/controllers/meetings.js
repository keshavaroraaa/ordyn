import { z } from "zod";
import { Project } from "../models/index.js";
import { check, id } from "../utils/validation.js";

// Store only a meeting code. Account selectors and tracking parameters stay private.
export const meetingCode = z
  .string()
  .trim()
  .max(1024)
  .regex(
    /^(?:https:\/\/meet\.google\.com\/)?[a-z]{3}-[a-z]{4}-[a-z]{3}\/?(?:[?#]\S*)?$/i,
    "Use a Google Meet link or a code like abc-defg-hij.",
  )
  .transform((value) =>
    value
      .toLowerCase()
      .replace(/^https:\/\/meet\.google\.com\//, "")
      .slice(0, 12),
  );

export async function shareMeeting({ space, session, params, user, body }) {
  const code = meetingCode.parse(body.link);
  const updated = await Project.findOneAndUpdate(
    { _id: id.parse(params.project), workspace: space.id, meeting: null },
    { $set: { meeting: { code, sharedBy: user.id } } },
    { new: true, runValidators: true, session },
  );
  check(
    updated,
    409,
    "Project unavailable or already has a link. Refresh the board.",
  );
  return updated.get("meeting");
}

export async function removeMeeting({ space, session, params, user, body }) {
  const filter = {
    _id: id.parse(params.project),
    workspace: space.id,
    "meeting._id": id.parse(body.meeting),
  };
  const admin = space.members.some(
    (m) => m.user.equals(user._id) && m.role === "Admin",
  );
  if (!admin) filter["meeting.sharedBy"] = user.id;
  const updated = await Project.findOneAndUpdate(
    filter,
    { $unset: { meeting: 1 } },
    { session },
  );
  check(
    updated,
    409,
    "The link changed or you cannot remove it. Refresh the board.",
  );
}

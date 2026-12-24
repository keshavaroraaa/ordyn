import mongoose from "mongoose";
const { Schema } = mongoose;
const user = { type: Schema.Types.ObjectId, ref: "User", required: true };

export const GoogleGrant = mongoose.model(
  "GoogleGrant",
  new Schema(
    {
      _id: user,
      encrypted: { type: String, required: true, select: false },
    },
    { timestamps: true },
  ),
);

export const GoogleRequest = mongoose.model(
  "GoogleRequest",
  new Schema({
    _id: String,
    user,
    version: Number,
    verifier: String,
    space: String,
    project: String,
    expires: { type: Date, expires: 0 },
  }),
);

// Keep concurrent function instances from creating duplicate rooms for a project.
export const MeetingLock = mongoose.model(
  "MeetingLock",
  new Schema({
    _id: { type: Schema.Types.ObjectId, ref: "Project" },
    owner: String,
    expires: { type: Date, expires: 0 },
  }),
);

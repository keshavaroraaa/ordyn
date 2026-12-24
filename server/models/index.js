import mongoose from "mongoose";
const { Schema } = mongoose;
const required = { type: String, required: true, trim: true };
const ref = (name, required = true) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required,
});
function model(name, fields, indexes = []) {
  const schema = new Schema(fields, { timestamps: true });
  for (const index of indexes) schema.index(index);
  return mongoose.model(name, schema);
}
export const User = model("User", {
  googleSub: {type:String,unique:true,sparse:true,select:false},
  name: required,
  email: { ...required, lowercase: true, unique: true },
  password: required,
  version: { type: Number, default: 0 },
});
export const Workspace = model(
  "Workspace",
  {
    name: required,
    members: [
      new Schema(
        { user: ref("User"), role: { ...required, enum: ["Admin", "Member"] } },
        { _id: false },
      ),
    ],
    revision: { type: Number, default: 0 },
  },
  [{ "members.user": 1 }],
);
export const Invitation = model(
  "Invitation",
  {
    user: ref("User"),
    workspace: ref("Workspace"),
    role: { ...required, enum: ["Admin", "Member"] },
    key: { ...required, unique: true },
  },
  [{ user: 1 }],
);
export const meetingSchema = new Schema({
  code: { ...required, match: /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/ },
  sharedBy: ref("User"),
});
export const Project = model(
  "Project",
  {
    name: required,
    description: String,
    meeting: meetingSchema,
    workspace: ref("Workspace"),
    createdBy: ref("User"),
  },
  [{ workspace: 1, createdAt: -1 }],
);
export const Task = model(
  "Task",
  {
    title: required,
    description: String,
    project: ref("Project"),
    workspace: ref("Workspace"),
    assigned: ref("User", false),
    createdBy: ref("User"),
    priority: { ...required, enum: ["Low", "Medium", "High"] },
    status: { ...required, enum: ["To Do", "In Progress", "Done"] },
    due: String,
  },
  [
    { workspace: 1, project: 1 },
    { workspace: 1, assigned: 1 },
  ],
);
export const Counter = model("Counter", {
  _id: String,
  count: Number,
  expires: { type: Date, expires: 0 },
});

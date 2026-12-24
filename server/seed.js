import "dotenv/config";
import mongoose from "mongoose";
import { connect } from "./config/db.js";
import { User, Workspace, Project, Task } from "./models/index.js";
import { email, check } from "./utils/validation.js";
try {
  const address = email.parse(process.argv[2]);
  await connect();
  const owner = await User.findOne({ email: address });
  check(owner, 404, "Register that email first.");
  await mongoose.connection.transaction(async (session) => {
    const [workspace] = await Workspace.create(
      [
        {
          name: "Demo · Studio North",
          members: [{ user: owner.id, role: "Admin" }],
        },
      ],
      { session },
    );
    const info = { workspace: workspace.id, createdBy: owner.id };
    const [project] = await Project.create(
      [
        {
          ...info,
          name: "Demo · Website Redesign",
          description: "Sample tasks for a design review.",
        },
      ],
      { session },
    );
    await Task.insertMany(
      [
        "Audit pages",
        "Design homepage",
        "Review navigation",
        "Plan interviews",
        "Check typography",
        "Choose colors",
      ].map((title, i) => ({
        ...info,
        project: project.id,
        title,
        description: "Sample task for demonstration only.",
        assigned: owner.id,
        status: ["To Do", "In Progress", "Done"][i % 3],
        priority: ["High", "Medium", "Low"][i % 3],
        due: new Date(Date.now() + (i - 1) * 86400000)
          .toISOString()
          .slice(0, 10),
      })),
      { session },
    );
  });
  console.log(
    "Created a separate demo workspace. Refresh Ordyn and switch workspaces.",
  );
} finally {
  await mongoose.disconnect();
}

import mongoose from "mongoose";
let connection;
export function connect() {
  if (
    !process.env.MONGODB_URI ||
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
  )
    throw Object.assign(
      new Error("Configure MONGODB_URI and JWT_SECRET on the server."),
      { status: 503 },
    );
  connection ??= mongoose
    .connect(process.env.MONGODB_URI, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 7000,
    })
    .then(async () => {
      await Promise.all(
        Object.values(mongoose.models).map((model) => model.init()),
      );
    })
    .catch(() => {
      connection = null;
      throw Object.assign(
        new Error("Database unavailable. Check Atlas access."),
        { status: 503 },
      );
    });
  return connection;
}

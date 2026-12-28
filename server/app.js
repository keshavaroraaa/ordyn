import express from "express";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { connect } from "./config/db.js";
import router from "./routes/index.js";
import { check } from "./utils/validation.js";
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "48kb" }), cookieParser());
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use(
  "/api",
  async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET") {
      const configured = process.env.CLIENT_URL || "http://localhost:5173";
      const production = [
        "https://ordyn.keshavarora.xyz",
        "https://ordyn-three.vercel.app",
      ];
      const origin =
        process.env.VERCEL_ENV === "production" &&
        production.includes(configured)
          ? production.find((url) => url === "https://" + req.get("host"))
          : configured;
      check(
        origin &&
          req.get("origin") === origin &&
          req.get("x-ordyn") === "1" &&
          req.is("application/json"),
        403,
        "Invalid request origin or headers.",
      );
      res.locals.googleRedirect = origin + "/google/callback";
    }
    await connect();
    next();
  },
  router,
);
app.use((req, res) => res.status(404).json({ error: "Route unavailable." }));
app.use((error, req, res, _next) => {
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return res
      .status(400)
      .json({ error: issue.path.join(" ") + " " + issue.message });
  }
  if (error.code === 11000)
    return res
      .status(409)
      .json({ error: "Email or invitation already exists." });
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large")
    return res.status(400).json({ error: "Invalid request body." });
  res.status(error.status || 500).json({
    error: error.status ? error.message : "Request failed. Please try again.",
  });
});
export default app;

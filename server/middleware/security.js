import jwt from "jsonwebtoken";
import { Counter, User } from "../models/index.js";
import { check } from "../utils/validation.js";
export const cookies = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production" || !!process.env.VERCEL,
  path: "/",
};
export function issue(res, user) {
  res.cookie(
    "session",
    jwt.sign({ sub: user.id, v: user.version }, process.env.JWT_SECRET, {
      expiresIn: "7d",
      algorithm: "HS256",
    }),
    { ...cookies, maxAge: 604800000 },
  );
}
export async function authenticate(req, res, next) {
  let token;
  try {
    token = jwt.verify(req.cookies.session, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    check(false, 401, "Sign in to continue.");
  }
  req.user = await User.findOne({ _id: token.sub, version: token.v });
  check(req.user, 401, "Session expired.");
  next();
}
export async function limit(key, max, minutes) {
  const window = minutes * 60000;
  const bucket = Math.floor(Date.now() / window);
  const counter = await Counter.findByIdAndUpdate(
    key + ":" + bucket,
    {
      $inc: { count: 1 },
      $setOnInsert: { expires: new Date((bucket + 1) * window) },
    },
    { upsert: true, new: true },
  );
  check(
    counter.count <= max,
    429,
    "Too many requests. Please try again later.",
  );
}

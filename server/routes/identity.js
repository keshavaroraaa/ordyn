import { randomBytes, createHash } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { User } from "../models/index.js";
import mongoose from "mongoose";
const GoogleRequest = mongoose.model(
  "IdentityRequest",
  new mongoose.Schema({
    _id: String,
    verifier: String,
    expires: { type: Date, expires: 0 },
  }),
);
import { configured, tokens } from "../services/google.js";
import { cookies, issue, limit } from "../middleware/security.js";
import { check, email } from "../utils/validation.js";

const router = Router();
const random = () => randomBytes(32).toString("base64url");
const hash = (s) => createHash("sha256").update(s).digest("base64url");
const redirect = () => process.env.CLIENT_URL + "/google/callback";
const verifier = new OAuth2Client();
router.post("/identity/:action", async (req, res) => {
  check(
    configured(),
    503,
    "Google sign-in is awaiting Google Cloud setup. Email is available.",
  );
  await limit(
    "identity:" +
      (process.env.VERCEL
        ? req.get("x-vercel-forwarded-for") || req.ip
        : req.ip),
    60,
    15,
  );
  if (req.params.action === "start") {
    const state = "login." + random(),
      browser = random(),
      secret = random();
    await GoogleRequest.create({
      _id: hash(state + browser),
      verifier: secret,
      expires: new Date(Date.now() + 600000),
    });
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: redirect(),
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account",
      state,
      nonce: hash(secret + "nonce"),
      code_challenge: hash(secret),
      code_challenge_method: "S256",
    });
    return res
      .cookie("identity_flow", browser, { ...cookies, maxAge: 600000 })
      .json({ url: "https://accounts.google.com/o/oauth2/v2/auth?" + params });
  }
  check(req.params.action === "complete", 404, "Unknown action.");
  const { state, code } = z
    .object({
      state: z.string().regex(/^login\.[\w-]{43}$/),
      code: z.string().min(1).max(4096),
    })
    .parse(req.body);
  const flow = await GoogleRequest.findOneAndDelete({
    _id: hash(state + req.cookies.identity_flow),
    expires: { $gt: new Date() },
  });
  check(flow, 400, "Google sign-in expired. Please try again.");
  res.clearCookie("identity_flow", cookies);
  const { ok, data } = await tokens({
    grant_type: "authorization_code",
    code,
    code_verifier: flow.verifier,
    redirect_uri: redirect(),
  });
  check(ok && data?.id_token, 401, "Google sign-in failed. Please try again.");
  const ticket = await verifier
    .verifyIdToken({
      idToken: data.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    .catch(() => null);
  const profile = ticket?.getPayload();
  check(
    profile?.nonce === hash(flow.verifier + "nonce") &&
      profile.email_verified === true &&
      typeof profile.sub === "string" &&
      profile.sub,
    401,
    "Cannot verify this Google account.",
  );
  const address = email.parse(profile.email);
  let user = await User.findOne({ googleSub: profile.sub });
  if (!user) {
    check(
      !(await User.exists({ email: address })),
      409,
      "This email already has an Ordyn account. Sign in with your password.",
    );
    user = await User.create({
      googleSub: profile.sub,
      email: address,
      name: (profile.name?.trim() || address.split("@")[0]).slice(0, 80),
      password: await bcrypt.hash(random(), 12),
    });
  }
  issue(res, user);
  res.json({ ok: true });
});
export default router;

import { test } from "node:test";
import { OAuth2Client } from "google-auth-library";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import app from "../server/app.js";
import { Task, User } from "../server/models/index.js";
import { limit } from "../server/middleware/security.js";
test(
  "workspace lifecycle on an isolated replica set",
  { skip: !process.env.TEST_MONGODB_URI },
  async (t) => {
    process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
    process.env.JWT_SECRET = randomUUID();
    delete process.env.GROQ_API_KEY;
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    t.after(async () => {
      server.close();
      await mongoose.disconnect();
    });
    function account() {
      const jar = new Map();
      return async (
        path,
        method = "GET",
        data = {},
        status = 200,
        origin = process.env.CLIENT_URL || "http://localhost:5173",
      ) => {
        const r = await fetch(
          "http://127.0.0.1:" + server.address().port + "/api" + path,
          {
            method,
            headers: {
              cookie: [...jar.values()].join("; "),
              origin,
              "x-ordyn": "1",
              "content-type": "application/json",
            },
            body: method === "GET" ? undefined : JSON.stringify(data),
          },
        );
        const body = await r.text();
        assert.equal(r.status, status, path + " " + body.slice(0, 120));
        for (const header of r.headers.getSetCookie()) {
          assert.match(header, /HttpOnly.*SameSite=Strict/);
          jar.set(header.split("=")[0], header.split(";")[0]);
        }
        return body ? JSON.parse(body) : null;
      };
    }
    const a = account(),
      b = account(),
      c = account();
    const make = (name) => ({
      email: randomUUID() + "@example.com",
      name,
      password: randomUUID(),
    });
    const owner = make("Owner"),
      member = make("Member");
    await a("/session", "GET", {}, 401);
    await a("/register", "POST", owner, 403, "https://invalid.example");
    await a("/register", "POST", owner, 201);
    assert.match((await User.findOne({ email: owner.email })).password, /^\$2/);
    await b("/register", "POST", member, 201);
    await c("/register", "POST", make("Guest"), 201);
    const workspace = await a("/spaces", "POST", { name: "Studio" }, 201);
    const base = "/spaces/" + workspace._id;
    await c(base, "GET", {}, 403);
    await a(
      base + "/members/" + (await a("/session")).user._id,
      "DELETE",
      {},
      409,
    );
    for (const accept of [false, true]) {
      await a(base + "/invitations", "POST", {
        email: member.email,
        role: "Member",
      });
      const [invite] = (await b("/session")).invitations;
      await b("/invitations/" + invite._id, "POST", { accept }, 204);
    }
    await b(base + "/projects", "POST", { name: "Project" }, 403);
    const project = await a(base + "/projects", "POST", { name: "Project" });
    const path = base + "/projects/" + project._id;
    await a(path, "PATCH", { name: "Updated" });
    const room = path + "/meeting";
    const link = "https://meet.google.com/abc-defg-hij?authuser=1";
    await c(room, "PUT", { link }, 403);
    await b(
      room,
      "PUT",
      { link: "https://meet.google.com.other.example/abc-defg-hij" },
      400,
    );
    const shared = await a(room, "PUT", { link });
    assert.equal(shared.code, "abc-defg-hij");
    assert.equal((await b(base)).projects[0].meeting.code, shared.code);
    await b(room, "PUT", { link }, 409);
    await b(room, "DELETE", { meeting: shared._id }, 409);
    await a(room, "DELETE", { meeting: shared._id });
    const next = await b(room, "PUT", { link: "xyz-abcd-efg" });
    await a(room, "DELETE", { meeting: shared._id }, 409);
    await a(room, "DELETE", { meeting: next._id });
    await t.test(
      "Google consent, automatic sharing and disconnect",
      async (t) => {
        const real = globalThis.fetch;
        const env = {
          CLIENT_URL: "http://localhost:5173",
          GOOGLE_CLIENT_ID: "test",
          GOOGLE_CLIENT_SECRET: "test",
          GOOGLE_TOKEN_KEY: "ab".repeat(32),
        };
        const original = { ...process.env };
        Object.assign(process.env, env);
        t.after(() => {
          globalThis.fetch = real;
          for (const k of Object.keys(env)) {
            if (original[k] === undefined) delete process.env[k];
            else process.env[k] = original[k];
          }
        });
        globalThis.fetch = async (url, options) => {
          if (String(url).startsWith("http://127.0.0.1:"))
            return real(url, options);
          if (url === "https://oauth2.googleapis.com/token") {
            if (options.body.get("code_verifier"))
              return Response.json({
                refresh_token: "mock-refresh",
                scope: "https://www.googleapis.com/auth/meetings.space.created",
              });
            assert.equal(options.body.get("refresh_token"), "mock-refresh");
            return Response.json({ access_token: "mock-access" });
          }
          if (url === "https://oauth2.googleapis.com/revoke")
            return Response.json({});
          assert.equal(url, "https://meet.googleapis.com/v2/spaces");
          assert.equal(options.headers.authorization, "Bearer mock-access");
          return Response.json({ meetingUri: link });
        };
        const accountGoogle = account();
        const start = async () =>
          new URL((await accountGoogle("/identity/start", "POST")).url)
            .searchParams;
        let login = await start();
        assert.equal(login.get("scope"), "openid email profile");
        t.mock.method(OAuth2Client.prototype, "verifyIdToken", async () => ({
          getPayload: () => ({
            sub: owner.password,
            nonce: login.get("nonce"),
            email_verified: true,
            email: owner.password + "@example.org",
            name: "Google User",
          }),
        }));
        const mockToken = globalThis.fetch;
        globalThis.fetch = async (url, options) =>
          options?.body?.get?.("code") === "identity"
            ? Response.json({ id_token: "mock" })
            : mockToken(url, options);
        const finish = (status = 200) =>
          accountGoogle(
            "/identity/complete",
            "POST",
            { code: "identity", state: login.get("state") },
            status,
          );
        await finish();
        const first = (await accountGoogle("/session")).user;
        await finish(400);
        await accountGoogle("/logout", "POST", {}, 204);
        login = await start();
        await finish();
        assert.equal((await accountGoogle("/session")).user._id, first._id);
        await c(room + "/connect", "POST", {}, 403);
        const params = new URL((await a(room + "/connect", "POST")).url)
          .searchParams;
        assert.equal(params.get("code_challenge_method"), "S256");
        const payload = { state: params.get("state"), code: "test" };
        await b("/google/complete", "POST", payload, 400);
        await a("/google/complete", "POST", payload);
        await a("/google/complete", "POST", payload, 400);
        assert.equal((await a("/google")).connected, true);
        const created = await a(room, "POST", {}, 201);
        await b(room, "POST", {}, 409);
        await c(base + "/meetings", "GET", {}, 403);
        assert.equal(
          (await b(base + "/meetings"))[0].meeting.code,
          "abc-defg-hij",
        );
        await a(room, "DELETE", { meeting: created._id });
        assert.equal((await a("/google", "DELETE")).revoked, true);
        assert.equal((await a("/google")).connected, false);
      },
    );
    assert.equal((await b(base)).projects[0].meeting, undefined);
    await b(path + "/ai/summary", "POST", {}, 503);
    await c(path + "/ai/generate", "POST", {}, 403);
    const row = {
      title: "Check",
      description: "",
      assigned: (await c("/session")).user._id,
      priority: "High",
      status: "To Do",
      due: "",
    };
    await b(path + "/tasks", "POST", { tasks: [row] }, 400);
    row.assigned = (await b("/session")).user._id;
    const [task] = await b(path + "/tasks", "POST", { tasks: [row] });
    await b(base + "/tasks/" + task._id, "PATCH", { status: "Done" });
    assert.equal((await a(base)).stats.percent, 100);
    await a(base + "/members/" + row.assigned, "DELETE");
    assert.equal((await a(base)).tasks[0].assigned, null);
    await b(base, "GET", {}, 403);
    await a(path, "DELETE");
    assert.equal(await Task.countDocuments({ project: project._id }), 0);
    const password = randomUUID();
    await a("/profile", "PATCH", { current: owner.password, password });
    await a("/logout", "POST", {}, 204);
    await a("/session", "GET", {}, 401);
    await a("/login", "POST", owner, 401);
    await a("/login", "POST", { ...owner, password });
    const key = randomUUID();
    await limit(key, 1, 1);
    await assert.rejects(limit(key, 1, 1), { status: 429 });
  },
);

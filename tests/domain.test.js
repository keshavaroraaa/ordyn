import { test } from "node:test";
import assert from "node:assert/strict";
import app from "../server/app.js";
import { consentUrl } from "../server/services/google.js";

test("production accepts only matching Ordyn hosts and origins", async (t) => {
  const hosts = ["ordyn.keshavarora.xyz", "ordyn-three.vercel.app"];
  const original = process.env;
  process.env = {
    ...original,
    VERCEL_ENV: "production",
    CLIENT_URL: "https://" + hosts[1],
    MONGODB_URI: "",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "test",
    GOOGLE_TOKEN_KEY: "ab".repeat(32),
  };
  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
    process.env = original;
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const { request } = await import("node:http");
  const status = (host, origin) =>
    new Promise((resolve, reject) => {
      request(
        {
          hostname: "127.0.0.1",
          port: server.address().port,
          path: "/api/identity/start",
          method: "POST",
          headers: {
            host,
            origin: "https://" + origin,
            "x-ordyn": "1",
            "content-type": "application/json",
          },
        },
        (r) => {
          r.resume();
          resolve(r.statusCode);
        },
      )
        .on("error", reject)
        .end("{}");
    });
  for (const host of hosts) {
    // Only a trusted request reaches the deliberately unconfigured database.
    assert.equal(await status(host, host), 503);
    assert.equal(await status(host, "untrusted.example"), 403);
    const redirect = "https://" + host + "/google/callback";
    assert.equal(
      new URL(consentUrl("state", "verifier", redirect)).searchParams.get(
        "redirect_uri",
      ),
      redirect,
    );
  }
  assert.equal(await status(hosts[0], hosts[1]), 403);
  assert.equal(await status("untrusted.example", "untrusted.example"), 403);
});

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { check } from "../utils/validation.js";
import { GoogleGrant } from "../models/google.js";
import { meetingCode } from "../controllers/meetings.js";

const scope = "https://www.googleapis.com/auth/meetings.space.created";
export function configured() {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_TOKEN_KEY,
    CLIENT_URL,
  } = process.env;
  return Boolean(
    GOOGLE_CLIENT_ID &&
    GOOGLE_CLIENT_SECRET &&
    /^[a-f0-9]{64}$/i.test(GOOGLE_TOKEN_KEY || "") &&
    CLIENT_URL,
  );
}
function client() {
  check(configured(), 503, "Google Meet needs server configuration.");
  return {
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
  };
}
function callback() {
  return process.env.CLIENT_URL + "/google/callback";
}

export function consentUrl(state, verifier) {
  const params = new URLSearchParams({
    client_id: client().client_id,
    redirect_uri: callback(),
    scope,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + params;
}

// Bind the encrypted grant to its Ordyn account, even if a record is copied.
export function seal(token, userId) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(process.env.GOOGLE_TOKEN_KEY, "hex"),
    iv,
  );
  cipher.setAAD(Buffer.from(userId));
  const body = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
function unseal(encrypted, userId) {
  const data = Buffer.from(encrypted, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(process.env.GOOGLE_TOKEN_KEY, "hex"),
    data.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(userId));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}

async function post(url, body, accessToken) {
  try {
    const response = await fetch(url, {
      method: "POST",
      body,
      headers: accessToken
        ? {
            authorization: "Bearer " + accessToken,
            "content-type": "application/json",
          }
        : {},
      signal: AbortSignal.timeout(9000),
      redirect: "error",
    });
    return {
      ok: response.ok,
      status: response.status,
      data: await response.json().catch(() => ({})),
    };
  } catch {
    check(false, 502, "Google did not respond. Please try again.");
  }
}
export function tokens(params) {
  return post(
    "https://oauth2.googleapis.com/token",
    new URLSearchParams({ ...client(), ...params }),
  );
}
export async function connectGoogle(userId, code, verifier) {
  const { ok, data } = await tokens({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: callback(),
  });
  check(
    ok && data?.refresh_token && data.scope?.split(" ").includes(scope),
    400,
    "Google Meet access was not granted. Reconnect and allow meeting creation.",
  );
  await GoogleGrant.updateOne(
    { _id: userId },
    { encrypted: seal(data.refresh_token, userId) },
    { upsert: true },
  );
}
async function readGrant(userId) {
  const grant = await GoogleGrant.findById(userId).select("+encrypted");
  check(grant, 409, "Connect Google before creating a meeting.");
  try {
    return { grant, token: unseal(grant.encrypted, userId) };
  } catch {
    check(
      false,
      409,
      "Google access needs renewal. Disconnect and reconnect Google.",
    );
  }
}
export async function disconnectGoogle(userId) {
  const grant =
    await GoogleGrant.findByIdAndDelete(userId).select("+encrypted");
  if (!grant) return true;
  try {
    const token = unseal(grant.encrypted, userId);
    const response = await post(
      "https://oauth2.googleapis.com/revoke",
      new URLSearchParams({ token }),
    );
    return response.ok;
  } catch {
    return false;
  }
}
export async function createSpace(userId) {
  check(configured(), 503, "Google Meet needs server configuration.");
  const { grant, token } = await readGrant(userId);
  const response = await tokens({
    grant_type: "refresh_token",
    refresh_token: token,
  });
  if (response.data?.error === "invalid_grant") {
    await GoogleGrant.deleteOne({ _id: userId, encrypted: grant.encrypted });
    check(false, 409, "Google access expired. Reconnect Google to continue.");
  }
  check(
    response.ok && response.data?.access_token,
    502,
    "Google authorization failed. Check OAuth settings and try again.",
  );
  const { ok, status, data } = await post(
    "https://meet.googleapis.com/v2/spaces",
    "{}",
    response.data.access_token,
  );
  check(
    status !== 429,
    429,
    "Google Meet rate limit reached. Try again later.",
  );
  check(
    status !== 403,
    403,
    "Google denied meeting creation. Check Meet API access and account permissions.",
  );
  const result = meetingCode.safeParse(data?.meetingUri);
  check(
    ok && result.success,
    502,
    "Google did not return a valid meeting link.",
  );
  return result.data;
}

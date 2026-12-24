# Deploy Ordyn on Vercel

Use one GitHub repository and one Vercel project. The browser and API must share a hostname. These steps describe a new deployment. You supply the accounts, credentials and final domain.

## 1. Prepare a release

Complete the [local guide](HOW_TO_RUN_LOCALLY.md) first. Open Command Prompt in the extracted project root and run

```bat
npm ci
npm run lint
npm test
npm run build
```

Expect a clean build in client/dist. The optional database test skips without TEST_MONGODB_URI. Test with a separate disposable database before release. Do not commit build outputs, secrets or test data.

Create a [GitHub account](https://github.com/signup) and [new repository](https://github.com/new) named ordyn. Start private and empty, with no generated README, license or ignore file. If Git asks for identity, configure your own GitHub display name and verified or GitHub-provided private email using git config user.name and git config user.email. Run

```bat
git init
git branch -M main
git add .
git status --short
git check-ignore .env
```

Confirm .env is ignored. Only .env.example belongs in Git. Review staged changes with git diff --cached. Replace YOUR_USERNAME below and authenticate through Git Credential Manager when prompted.

```bat
git commit -m "Build Ordyn workspace and project management"
git remote add origin https://github.com/YOUR_USERNAME/ordyn.git
git push -u origin main
```

If a secret ever enters Git history, revoke and rotate it immediately before sharing the repository.

## 2. Set up production services

- Create a separate [Atlas project and cluster](https://www.mongodb.com/docs/atlas/getting-started/) as in the local guide. Choose Free if available. In Security → Database & Network Access add a dedicated database user with a generated password and readWrite only on ordyn_prod. Select Connect → Drivers → Node.js. Set the URI database to /ordyn_prod before the question mark and percent-encode special characters in credentials.
- Vercel [outbound addresses](https://vercel.com/docs/networking/static-ips) are dynamic by default. Where Static IPs are available, enable them for the function region and add each supplied address to the Atlas IP access list. Adding your home IP alone will not allow the production function to connect.
- If you choose the broad fallback, use Atlas Network Access → Add IP Address → 0.0.0.0/0. This allows connection attempts from **every IPv4 address**. Only consider it for a low-risk demonstration with no sensitive data. Keep TLS enabled, use a unique restricted database account, monitor activity, rotate passwords and narrow or remove access as soon as possible. Skip this fallback if your security requirements prohibit it.
- Create a separate [Groq API key](https://console.groq.com/keys). Confirm availability in the [model catalog](https://console.groq.com/docs/models). Use openai/gpt-oss-20b by default. llama-3.3-70b-versatile is listed as Enterprise. The application expects [JSON object mode](https://console.groq.com/docs/structured-outputs).
- Generate a fresh production signing secret locally and save it privately.

```bat
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

## 3. Configure one Vercel project

1. Sign in at [Vercel](https://vercel.com/new) with GitHub. Choose Add New → Project, grant access to this repository and select Import.
2. Keep the root directory at the repository root (./). Select **Vite**, Node.js **24.x**, production branch main. Keep the root package-lock.json. Set the install command to npm ci, build command to npm run build and output directory to client/dist. The checked-in vercel.json specifies those commands and paths. Do not set the root to client.
3. In Environment Variables, set the following for **Production**. Restrict preview deployments to separate test data and keys or leave credentials unset. Mark secrets sensitive where available.

| Name | Value |
|---|---|
| MONGODB_URI | Full production SRV string with database name |
| JWT_SECRET | Fresh random output above |
| GROQ_API_KEY | Production key, optional for core functionality |
| GROQ_MODEL | openai/gpt-oss-20b or your enabled model |
| CLIENT_URL | https://YOUR-PROJECT.vercel.app with no trailing slash |

Leave PORT unset. Use the platform production NODE_ENV default. Never prefix secrets with VITE_. Vercel supplies VERCEL, which also enables Secure cookies. Do not expose production secrets to untrusted branches.

4. Deploy. Open Settings → Domains, copy the actual stable HTTPS hostname, then check Settings → Environment Variables. If CLIENT_URL differs, update it and use Deployments → latest production deployment → Redeploy. Repeat after any environment change. Use the canonical URL for testing, including after a custom domain change.
5. Check build logs and Functions. [Vite](https://vercel.com/docs/frameworks/frontend/vite) serves static assets. The first [rewrite](https://vercel.com/docs/routing/rewrites) directs /api/* to api/index.js, a [Node function](https://vercel.com/docs/functions/runtimes/node-js) exporting Express. The other rewrite sends browser routes to /index.html for React Router. There is no separate Express listener in production. A warm function reuses its MongoDB connection promise and a small pool. Cold instances connect separately.

## 4. Confirm the live deployment

1. Visit https://YOUR-PROJECT.vercel.app/api/health and expect {"ok":true}. Open /dashboard while signed out. Expect the login page after the database connects.
2. Register on the production hostname. Inspect DevTools → Application → Cookies for session with Secure, HttpOnly and SameSite Strict. Never copy its value. Reload, sign out and sign back in. Cross-origin writes should be denied.
3. Create a workspace, project and task. Reload the board's deep URL. Edit the due date, move the card, refresh and check analytics. Confirm the records under Atlas Browse Collections.
4. Use a second registered account in a private window. Invite it as Member via Team, accept in that window and open the same project. Verify role restrictions and active board updates within approximately seven seconds. Test with both windows visible.
5. Follow the three AI checks in the local guide. Review and confirm selected tasks, compare summary statistics, accept or reject changes. Check Vercel Logs for failures without logging private content.
6. Remove only your test project and confirm its tasks disappear. Check mobile navigation and a refreshed deep link again.

## 5. Update and troubleshoot

After local tests, review changed files and push main. Vercel's Git connection builds a new deployment. Inspect the deployment status and repeat the smoke checks. Use Redeploy for configuration changes. Reverting application code does not undo database writes.

```bat
git status
git add client server api tests
git diff --cached
git commit -m "Refine project workflow"
git push origin main
```

Stage root config or documentation explicitly when changed.

| Symptom | Check |
|---|---|
| Install or build fails | Root directory, Node version, npm ci and lockfile. After dependency changes run npm install locally and commit updated manifests and lockfile together. |
| HTML returned for API calls | Check /api/health, root api/index.js and rewrite order. Remove conflicting dashboard redirects. |
| Refresh gives 404 | Confirm Vite preset, client/dist and SPA fallback. Redeploy from the repository root. |
| 401 or 403 | Check exact HTTPS origin and stable JWT_SECRET, sign in again on the production domain and check membership. Keep CORS closed. |
| 503 or connection timeout | Check environment scope, cluster state, password escaping, database permissions, IP access list and deployment region. |
| 429, 502 or AI unavailable | Check key, model authorization, quota and logs. Shorten the objective or wait for the window to reset. Core tasks remain available without Groq. |
| Function timeout | Check cold connection latency and Atlas region. Ensure the function duration setting is supported. Groq has a 20-second timeout and no automatic retries. |

## Operating limits

[Vercel Hobby](https://vercel.com/docs/plans/hobby) is intended for personal, non-commercial use. Check [function limits](https://vercel.com/docs/functions/limitations) for included compute, invocations and execution time. This project requests a 60-second maximum. Cold starts and seven-second board polling consume resources. Each continuously active board can make about 514 polls per hour. [Free Atlas clusters](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) have storage, connection and throughput limits and may pause after 30 days without connections. Resume from Atlas before a demo. [Groq limits](https://console.groq.com/docs/rate-limits) depend on organization and model. Large projects can exceed token quotas. Free service and continuous availability are not guaranteed.

For one-click meetings, follow [Google Meet setup](GOOGLE_MEET.md).

# Ordyn

[Open Ordyn](https://ordyn-three.vercel.app) · [![Checks](https://github.com/keshavaroraaa/ordyn/actions/workflows/checks.yml/badge.svg)](https://github.com/keshavaroraaa/ordyn/actions/workflows/checks.yml) · [Local setup](HOW_TO_RUN_LOCALLY.md) · [Deploy](HOW_TO_DEPLOY_ONLINE.md)

Ordyn brings a team’s tasks, project boards and Google Meet calls into one workspace. When someone is away, **Cover Plan** finds deadlines at risk and suggests who can take over. Try it on the homepage without an account.

![Ordyn landing page with a moving field of dots](docs/screens/home1440.png)

## Cover Plan

Choose a teammate and the last day they will be away. Review open tasks due by that date, including overdue work. Exclude unavailable people and adjust suggestions. Copying the proposed handoff leaves the board unchanged. Confirm each assignment to save it through the existing task API.

Suggestions prioritize fewer same-day deadlines, fewer open tasks and previous work on the project. The preview counts each proposed assignment before calculating the next one. Counts cannot measure hours, skills or actual availability. Dates use UTC. No Groq key is needed for handoffs.

![Cover Plan](docs/screens/cover1440.png)

## Project meetings

After [Google setup](GOOGLE_MEET.md), open **Meet → Connect Google & create**. Consent creates and shares the first meeting. Use **Start Meet** on the project board for subsequent calls. Without credentials, share an existing Google Meet link manually.

All workspace members can see the shared link. The project board shows **Join** and **Agenda** on the next seven-second refresh. Other pages can access the meeting from Meet. One link stays pinned per project until its sharer or a workspace admin removes it. Removing the link does not end the Google call or revoke previously shared access. Google controls admission and link expiry.

Quick agenda lists up to three open tasks, prioritizing overdue work, today's deadlines and high priority. Copy agenda includes the shared link if available, task names, owners and deadlines. Share only with authorized recipients. Add follow-up task preselects the meeting project.

![Project meeting](docs/screens/meeting1440.png)

## Product

![Dashboard with sample projects](docs/screens/dashboard1440.png)

![Kanban board](docs/screens/board1440.png)

Open [the screenshot gallery](docs/screenshots.html) locally to compare desktop, tablet and phone layouts.

- **Accounts** — sign in with Google or email and password. Google Meet uses a separate permission. Email accounts use bcrypt with a cost of 12.
- **Workspaces** — switch teams, invite registered accounts, accept or decline in-app invitations, and manage Admin and Member access.
- **Projects** — manage project descriptions and track completion from tasks.
- **Tasks** — assign work, edit deadlines and priority, search, filter and see personal assignments.
- **Board** — drag between To Do, In Progress and Done, or edit Status in the task panel. Changes appear optimistically and revert after a failed save. Active boards use seven-second polling for near-real-time synchronization.
- **AI Assistant** — review editable task drafts, read a summary alongside calculated counts and decide on each priority suggestion.
- **Dashboard** — see workspace totals, status distribution, project progress and upcoming and overdue deadlines.

<img src="docs/screens/board390.png" width="260" alt="Mobile task board from a local test workspace">

Screenshots are from a local browser session using sample data. The landing board is an interactive example that resets on reload. Registered accounts start without demo records.

## Run

Use Node.js 24 LTS, npm and MongoDB Atlas or a local replica set. From Windows Command Prompt, clone the repository and create a local configuration file.

```bat
git clone https://github.com/keshavaroraaa/ordyn.git
cd ordyn
copy .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Set MONGODB_URI, paste the generated value into JWT_SECRET, and add GROQ_API_KEY for AI. Keep CLIENT_URL at http://localhost:5173.

```bat
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Follow [Windows setup and troubleshooting](HOW_TO_RUN_LOCALLY.md) for service accounts, environment variables, collaboration checks and the optional seed.

## Architecture

```mermaid
flowchart LR
  UI[React and React Router] --> Q[TanStack Query]
  Q -->|same-origin JSON| API[Express /api]
  API --> Auth[JWT and workspace checks]
  Auth --> Controllers[Controllers]
  Controllers --> DB[(MongoDB Atlas via Mongoose)]
  Controllers --> AI[Validated assistant service]
  AI -->|Groq SDK| Groq[Groq API]
  AI -->|drafts only| UI
```

The root npm workspace holds development tools. The Vite client uses JavaScript, Tailwind CSS, Inter, Lucide, dnd-kit and Recharts. The Express server uses Zod, bcrypt, signed JWTs and Mongoose. During development Vite proxies /api to server/local.js. In production api/index.js exports the same Express app to Vercel. See [single-project deployment](HOW_TO_DEPLOY_ONLINE.md).

**Storage.** Users have normalized unique emails. Workspaces embed member references and roles so last-admin checks operate on a single document. Invitations have a unique workspace and user key. Acceptance uses a conditional membership check. Projects reference a workspace and creator. Tasks reference their project, workspace, creator and optional assignee. Writes increment the workspace revision inside a transaction so conflicting edits retry against current membership. Removing a member clears assignments. Project deletion removes related tasks in the same transaction. Expiring counter documents enforce fixed-window limits across function instances.

### HTTP API

All paths below start with /api. Replace :s with a workspace ID. Successful responses are JSON except for empty 204 responses. Errors contain an error string. Send JSON with X-Ordyn set to 1 and the configured Origin for mutations.

| Method | Path | Purpose |
|---|---|---|
| GET | /health | Routing check |
| POST | /register, /login, /logout | Session lifecycle |
| GET, PATCH | /session (GET), /profile (PATCH) | Identity, invitations and settings |
| POST | /spaces, /invitations/:id | Create a workspace or respond to an invitation |
| GET | /spaces/:s | Members, projects, tasks and computed dashboard statistics |
| POST, DELETE | /spaces/:s/invitations (POST), /spaces/:s/members/:id (DELETE) | Admin membership changes |
| POST, PATCH, DELETE | /spaces/:s/projects, /spaces/:s/projects/:id | Create or manage projects as Admin |
| PUT, DELETE | /spaces/:s/projects/:id/meeting | Share a Meet link or remove it by meeting ID |
| POST | /spaces/:s/projects/:id/meeting/connect | Start Google authorization |
| POST | /google/complete | Exchange the single-use authorization code |
| GET, DELETE | /google | Check or disconnect Google |
| POST | /spaces/:s/projects/:id/meeting | Create and share a Google Meet |
| GET | /spaces/:s/meetings | List shared meetings for members |
| POST | /spaces/:s/projects/:id/tasks | Save one to eight reviewed tasks |
| PATCH, DELETE | /spaces/:s/tasks/:id | Update fields or delete |
| POST | /spaces/:s/projects/:id/ai/:mode | generate, summary or priorities |

## Security and limits

- Passwords use bcrypt cost 12. Seven-day HttpOnly SameSite Strict cookies use Secure on Vercel. Password changes and logout invalidate older sessions everywhere. Session tokens stay out of web storage. Writes require the configured origin, a custom header and JSON. Cross-origin access is closed.
- Authentication is limited to 30 attempts per IP per 15 minutes, password changes to eight per account per 15 minutes and AI to ten per account per ten minutes. Registering accounts is public. Password accounts do not verify email ownership or support password recovery. Google sign-in requires a verified address and does not automatically link an existing password account.
- Groq receives the project name and description plus an objective or task data. Account records and internal task IDs are omitted. Free text can contain sensitive data. The server limits inputs and outputs, validates JSON and maps suggestions to known tasks. Counts are computed in code. Treat generated prose as fallible. Analysis supports up to 100 tasks and uses the first 220 characters of each task description.
- Dates are calendar days with a UTC cutoff. The workspace endpoint reads the whole workspace, which suits small teams. Simultaneous edits to the same field use the last successful write. Polling adds database reads and function invocations. Background tabs pause scheduled refetches. The app has no offline mode.
- Live Atlas, Groq and Vercel require your own accounts. Check quotas and deployment settings before sharing a demo.

## Verification

Run npm run lint, npm test and npm run build from the root. Use npm run format to apply Prettier. Tests use Node's built-in runner. Pure tests cover dates, metrics, validation, AI parsing and simulated provider failures. The HTTP lifecycle test requires TEST_MONGODB_URI pointing to a disposable MongoDB replica set. It writes data, tests authentication and role boundaries, exercises invitations and validates task cleanup. It does not contact Groq. See the guides for live checks.

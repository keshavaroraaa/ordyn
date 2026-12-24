# Run Ordyn on Windows 11

## 1. Prepare the computer

1. Install [Node.js](https://nodejs.org/en/download) using the Windows x64 installer. Choose Node 24 LTS with npm and PATH enabled. Use Node 22.12+ or 24.x for development. No native build tools should be necessary on standard Windows x64.
2. Install [Git for Windows](https://git-scm.com/download/win) with command line access and [VS Code](https://code.visualstudio.com/download) with Add to PATH enabled. Restart open terminals.
3. In File Explorer right-click ordyn.zip, choose Extract All and select a short path such as C:\Projects. Open the extracted folder containing package.json, client and server in VS Code via File → Open Folder. The examples assume C:\Projects\ordyn.
4. Choose Terminal → New Terminal. Use the dropdown to open **Command Prompt**. Run

```bat
cd /d C:\Projects\ordyn
node -v
npm -v
git --version
dir
```

Expect version numbers and package-lock.json. If commands are missing, reopen VS Code or reinstall with PATH enabled. PowerShell users can run npm.cmd if script execution is restricted.

## 2. Connect Atlas

1. Register at [MongoDB Atlas](https://cloud.mongodb.com/) and create a project, for example Ordyn Local. Follow the [Atlas setup guide](https://www.mongodb.com/docs/atlas/getting-started/). Choose Create or Build a Database, select **Free** (M0 where offered), a nearby region and a cluster name. Check the price before creating it. Wait until the cluster is ready.
2. In Security → Database & Network Access (or Database Access), add a password database user. This is separate from your Atlas login. Generate and save a strong password. Assign readWrite on only the ordyn database via specific privileges. Allow the user to create collections and indexes there.
3. Under Network Access → IP Access List, choose Add Current IP Address and save. Wait for activation. Repeat when your public IP changes. Keep local access narrow.
4. From Database → Clusters → Connect → Drivers choose Node.js and copy the SRV string. Keep your real host and query options, replace the username and password placeholders and put ordyn between the slash and question mark. Percent-encode special characters in credentials, e.g. @ becomes %40 and # becomes %23. Do not encode the entire URI or retain angle brackets. The database appears after writes.

## 3. Configure the root .env

Create an account at [Groq Console](https://console.groq.com/keys). Choose Create API Key, give it a descriptive name and copy the key privately. Check [model access](https://console.groq.com/docs/models) and [usage limits](https://console.groq.com/docs/rate-limits). Leave the key empty for a core-only run.

In Command Prompt from the project root, run once

```bat
copy .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Paste the generated random value into JWT_SECRET. Edit C:\Projects\ordyn\.env in VS Code. This example shows placeholders you must replace.

```dotenv
MONGODB_URI=mongodb+srv://USER:ENCODED_PASSWORD@HOST/ordyn?retryWrites=true&w=majority
JWT_SECRET=REPLACE_WITH_RANDOM_OUTPUT
GROQ_API_KEY=REPLACE_WITH_PRIVATE_KEY
GROQ_MODEL=openai/gpt-oss-20b
CLIENT_URL=http://localhost:5173
PORT=3000
NODE_ENV=development
```

MONGODB_URI selects the database. JWT_SECRET signs sessions and must be private and at least 32 characters. GROQ_API_KEY authenticates server-side requests. GROQ_MODEL selects a JSON-capable model. Use llama-3.3-70b-versatile if your account has Enterprise access. CLIENT_URL is the exact trusted browser origin without a trailing slash. PORT is the local API port and the Vite proxy target. NODE_ENV controls cookie security. Keep secrets out of client files, screenshots and Git. There are no VITE secrets or client environment files.

## 4. Start and try it

```bat
npm install
npm run dev
```

Keep this window running. Expect Vite on 5173 and Ordyn API on 3000. Open [Ordyn](http://localhost:5173) using that exact address. [API health](http://localhost:5173/api/health) should show {"ok":true}. Health checks routing only. Press Ctrl+C to stop. Restart after editing .env.

1. Click Get started, enter your name, email and a unique password (8 or more characters, up to 72 UTF-8 bytes). Create a workspace. The creator is its Admin.
2. Open Projects → New project. Enter a name and a description, then Create project. Use Add task, enter a title, assign yourself, pick a priority and date, then save. Open My Tasks. Return to the board and drag a card or click it and change Status. Refresh to verify persistence. Check Dashboard counts.
3. In a private browser window register a second account. In the first window open Team and send an invitation to that exact registered email as Member. In the second window open or reload Team and accept. No mail is sent. Switch workspaces if necessary. Open the same board in both windows. Assign a task to the second account and move it. Allow about seven seconds on a visible board or refocus the window. Verify the member can edit tasks but has no project management controls. Try removing the member as Admin and check that assigned tasks become unassigned.
4. On a board choose AI Assistant. Use a non-sensitive objective such as “Prepare a website accessibility review”. Generate tasks, edit one, uncheck another and confirm. Verify only selected tasks appear. Try Project summary and compare its counts with the board. Assign an overdue date to an open low-priority task, then try Suggest priorities. Accept or reject individual suggestions. An empty set is valid. Check that rejected changes never appear.
5. Open the top-right profile menu for settings, password changes and sign out. Sign out invalidates sessions across devices.

Optional demo data, after registration, from a second terminal with the server configured

```bat
npm run seed -- your-registration@example.com
```

Replace the address with your registered address. Each run creates a new labeled sample workspace. Refresh and switch to it. Skip this on production.

## 5. Verify changes

From the same root in another Command Prompt

```bat
npm run lint
npm test
npm run build
```

Expect clean lint, passing unit tests, one skipped database test without configuration, and client\dist. For integration coverage, use a **disposable** test Atlas database on a separate cluster or with a separate database user scoped to ordyn_test. Set TEST_MONGODB_URI in the terminal before testing, replacing the sample URI. The tests create persistent records. Never point them at production.

```bat
set "TEST_MONGODB_URI=mongodb+srv://USER:PASSWORD@HOST/ordyn_test"
npm test
set "TEST_MONGODB_URI="
```

## Troubleshooting

- **Connection timeout or DNS error** — confirm the cluster is active, the host exactly matches Connect → Drivers, your current public IP is allowed and your network permits Atlas DNS and outbound traffic.
- **Authentication failed in Atlas** — reset the database user's password, check its role and URI encoding. Leave the driver-provided authentication options intact.
- **Configuration unavailable** — confirm .env sits beside the root package.json without a .txt suffix. Check spelling and restart both processes.
- **Port in use** — stop the earlier server with Ctrl+C. For an API conflict set PORT=3001 and restart. Free port 5173 for Vite.
- **Installation errors** — verify Node and npm versions, network and registry access. Close running servers, then use npm ci with the supplied lockfile. Avoid mixing npm with another package manager.
- **401 or repeated sign-in** — use a stable secret. Clear localhost cookies and log in again after changing it. Allow cookies. Use development mode for local HTTP.
- **403 or CORS** — open localhost:5173, avoid mixing localhost and 127.0.0.1. Check CLIENT_URL, same-origin /api and workspace permissions. Never enable wildcard CORS.
- **AI unavailable** — verify the key, model access, quota and connection. For 429 wait for both the local limit and provider window to reset. For 502 try a shorter objective or check JSON support. Do not paste a private key into the web UI.

For one-click meetings, follow [Google Meet setup](GOOGLE_MEET.md).
